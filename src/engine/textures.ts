import * as THREE from 'three';
import { BlockId, CustomBlockDef } from '../types';

/**
 * Ultra-Realistic 64x64 Procedural Minecraft-Style Voxel Texture Atlas (10x12 = 120 tiles, 640x768 px).
 * Uses direct ImageData pixel writing for <25ms startup on Android and single-atlas GPU batching.
 * Features:
 * - Micro-relief lighting, woodgrain fibers, porous concrete aggregate, stone strata, mortar shadows,
 *   detailed grass/foliage depth, brushed metals with rivets, translucent glass with reflections
 * - Dedicated Crafting Table (brown wood + dark gray hammer on left + yellow tool/ruler on right)
 * - Concrete City Road tile + 16 Colored Concrete blocks
 * - Full 34x34 (and legacy 16x16) Custom Block Creator compatibility on slots 80..99
 */
export const ATLAS_COLS = 10;
export const ATLAS_ROWS = 14;
export const TILE_SIZE = 64;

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
  // 2.3.0 Dedicated Crafting Table & City Concrete Road (116..118)
  CraftingTableSide = 116,
  CraftingTableTop = 117,
  RoadConcrete = 118,
  // 3.0.0 Colored Flowers (120..128), Wool (129) & Vehicle Parts (130..133)
  FlowerYellow = 120,
  FlowerBlue = 121,
  FlowerPurple = 122,
  FlowerOrange = 123,
  FlowerPink = 124,
  FlowerWhite = 125,
  FlowerCyan = 126,
  FlowerMagenta = 127,
  FlowerBlack = 128,
  Wool = 129,
  VehicleWheel = 130,
  VehicleWheelLarge = 131,
  VehicleSeat = 132,
  VehicleEngine = 133,
}

type RGBA = [number, number, number, number];

function hexToRgba(hex: string, alpha = 255): RGBA {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const v = parseInt(clean, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255, alpha];
}

function shadeRgba(c: RGBA, factor: number): RGBA {
  return [
    Math.max(0, Math.min(255, Math.round(c[0] * factor))),
    Math.max(0, Math.min(255, Math.round(c[1] * factor))),
    Math.max(0, Math.min(255, Math.round(c[2] * factor))),
    c[3],
  ];
}

function mixRgba(a: RGBA, b: RGBA, t: number): RGBA {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
    Math.round(a[3] + (b[3] - a[3]) * k),
  ];
}

function hashTile(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hashTile(xi, yi, seed);
  const b = hashTile(xi + 1, yi, seed);
  const c = hashTile(xi, yi + 1, seed);
  const d = hashTile(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbmTile(x: number, y: number, seed: number): number {
  return (
    smoothNoise(x * 0.12, y * 0.12, seed) * 0.52 +
    smoothNoise(x * 0.28, y * 0.28, seed + 17) * 0.31 +
    hashTile(x >> 1, y >> 1, seed + 53) * 0.17
  );
}

class AtlasBuffer {
  public readonly width = ATLAS_COLS * TILE_SIZE;
  public readonly height = ATLAS_ROWS * TILE_SIZE;
  public readonly data: Uint8ClampedArray;
  public readonly imageData: ImageData;

  constructor(ctx: CanvasRenderingContext2D) {
    this.imageData = ctx.createImageData(this.width, this.height);
    this.data = this.imageData.data;
  }

  public drawTile(
    tileIdx: number,
    painter: (setPx: (x: number, y: number, c: RGBA) => void, seed: number) => void
  ) {
    const ox = (tileIdx % ATLAS_COLS) * TILE_SIZE;
    const oy = Math.floor(tileIdx / ATLAS_COLS) * TILE_SIZE;
    const w = this.width;
    const buf = this.data;
    const setPx = (x: number, y: number, c: RGBA) => {
      if (x < 0 || x >= TILE_SIZE || y < 0 || y >= TILE_SIZE) return;
      const i = ((oy + y) * w + (ox + x)) * 4;
      buf[i] = c[0];
      buf[i + 1] = c[1];
      buf[i + 2] = c[2];
      buf[i + 3] = c[3];
    };
    painter(setPx, (tileIdx + 1) * 7919);
  }
}

function drawMicroReliefBlock(
  atlas: AtlasBuffer,
  idx: number,
  baseHex: string,
  darkHex: string,
  lightHex: string,
  relief = 0.22,
  bevel = true
) {
  const base = hexToRgba(baseHex);
  const dark = hexToRgba(darkHex);
  const light = hexToRgba(lightHex);
  atlas.drawTile(idx, (px, seed) => {
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        // Snap micro-detail to 2x2 crisp Minecraft-style sub-pixels with 1px fine micro-grain
        const sx = x >> 1;
        const sy = y >> 1;
        const h = fbmTile(sx * 2, sy * 2, seed);
        const hL = fbmTile((sx - 1) * 2, sy * 2, seed);
        const hU = fbmTile(sx * 2, (sy - 1) * 2, seed);
        const slope = (h - hL + (h - hU)) * relief * 2.2;
        const grain = (hashTile(x, y, seed + 101) - 0.5) * 0.14;

        let col = h < 0.45 ? mixRgba(dark, base, h / 0.45) : mixRgba(base, light, (h - 0.45) / 0.55);
        col = shadeRgba(col, 1 + slope + grain);

        if (bevel) {
          if (x === 0 || y === 0) col = shadeRgba(col, 1.14);
          else if (x === TILE_SIZE - 1 || y === TILE_SIZE - 1) col = shadeRgba(col, 0.8);
          else if (x === 1 || y === 1) col = shadeRgba(col, 1.05);
        }
        px(x, y, col);
      }
    }
  });
}

function drawConcrete64(
  atlas: AtlasBuffer,
  idx: number,
  baseHex: string,
  lightHex: string,
  darkHex: string
) {
  const base = hexToRgba(baseHex);
  const light = hexToRgba(lightHex);
  const dark = hexToRgba(darkHex);
  atlas.drawTile(idx, (px, seed) => {
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        // Porous troweled concrete with fine mineral aggregate & crisp subtle Minecraft border
        const n = fbmTile(x * 0.9, y * 0.9, seed);
        const pore = hashTile(x, y, seed + 303);
        let col = n < 0.5 ? mixRgba(dark, base, n * 2) : mixRgba(base, light, (n - 0.5) * 2);
        if (pore > 0.955) col = shadeRgba(col, 1.15);
        else if (pore < 0.04) col = shadeRgba(col, 0.82);
        else col = shadeRgba(col, 0.96 + pore * 0.08);

        if (x === 0 || y === 0) col = shadeRgba(col, 1.08);
        else if (x === TILE_SIZE - 1 || y === TILE_SIZE - 1) col = shadeRgba(col, 0.88);
        px(x, y, col);
      }
    }
  });
}

function drawOre64(atlas: AtlasBuffer, idx: number, gemHex: string, gemHiHex: string, gemDarkHex: string) {
  const stoneBase = hexToRgba('#7b8aa0');
  const stoneDark = hexToRgba('#475569');
  const stoneLight = hexToRgba('#94a3b8');
  const gem = hexToRgba(gemHex);
  const gemHi = hexToRgba(gemHiHex);
  const gemDark = hexToRgba(gemDarkHex);

  const clusters = [
    [14, 15, 7.5],
    [45, 19, 8.5],
    [25, 44, 8.0],
    [49, 48, 6.8],
    [13, 50, 5.2],
  ];

  atlas.drawTile(idx, (px, seed) => {
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        let inGem = false;
        let isRim = false;
        let gx = 0;
        let gy = 0;
        for (const [cx, cy, cr] of clusters) {
          const jitter = (hashTile(x >> 2, y >> 2, seed + cx) - 0.5) * 2.8;
          const d = Math.hypot(x - cx, y - cy) + jitter;
          if (d < cr) {
            inGem = true;
            gx = x - cx;
            gy = y - cy;
            break;
          }
          if (d < cr + 2.0) isRim = true;
        }

        if (inGem) {
          const facet = gx + gy;
          const col = facet < -2 ? gemHi : facet > 2.5 ? gemDark : gem;
          px(x, y, shadeRgba(col, 0.92 + hashTile(x >> 1, y >> 1, seed + 9) * 0.18));
        } else {
          const h = fbmTile((x >> 1) * 2, (y >> 1) * 2, seed);
          let col = h < 0.5 ? mixRgba(stoneDark, stoneBase, h * 2) : mixRgba(stoneBase, stoneLight, (h - 0.5) * 2);
          if (isRim) col = shadeRgba(col, 0.65);
          else col = shadeRgba(col, 0.94 + hashTile(x, y, seed + 33) * 0.12);
          px(x, y, col);
        }
      }
    }
  });
}

function drawLiquid64(atlas: AtlasBuffer, idx: number, baseHex: string, deepHex: string, rippleHex: string, alpha = 210) {
  const base = hexToRgba(baseHex, alpha);
  const deep = hexToRgba(deepHex, alpha);
  const rip = hexToRgba(rippleHex, Math.min(255, alpha + 35));
  atlas.drawTile(idx, (px, seed) => {
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const w1 = Math.sin(x * 0.24 + Math.sin(y * 0.18) * 1.8);
        const w2 = Math.cos(y * 0.32 + x * 0.12);
        const n = fbmTile(x, y, seed);
        if (w1 > 0.78 && (y % 16 < 4)) {
          px(x, y, rip);
        } else {
          px(x, y, mixRgba(deep, base, Math.max(0, Math.min(1, n * 0.7 + (w2 + 1) * 0.18))));
        }
      }
    }
  });
}

export interface VoxelAtlasBundle {
  canvas: HTMLCanvasElement;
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
  const atlas = new AtlasBuffer(ctx);

  // 1. Ultra-Realistic Minecraft Grass Top & Irradiated Grass Top
  const grassDark = hexToRgba('#14532d');
  const grassMid = hexToRgba('#16a34a');
  const grassBright = hexToRgba('#4ade80');
  const grassTip = hexToRgba('#86efac');
  atlas.drawTile(TileIndex.GrassTop, (px, seed) => {
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const h = fbmTile((x >> 1) * 2, (y >> 1) * 2, seed);
        const blade = hashTile(x >> 1, y, seed + 51);
        let col = h < 0.48 ? mixRgba(grassDark, grassMid, h / 0.48) : mixRgba(grassMid, grassBright, (h - 0.48) / 0.52);
        if (blade > 0.84) col = mixRgba(col, grassTip, 0.55);
        else if (blade < 0.12) col = shadeRgba(col, 0.78);
        if (x === 0 || y === 0) col = shadeRgba(col, 1.1);
        else if (x === TILE_SIZE - 1 || y === TILE_SIZE - 1) col = shadeRgba(col, 0.82);
        px(x, y, col);
      }
    }
  });

  drawMicroReliefBlock(atlas, TileIndex.IrradiatedGrassTop, '#eab308', '#854d0e', '#fef08a', 0.25);

  // 2. Dirt with realistic soil clods & tiny embedded pebbles
  const dirtDark = hexToRgba('#4a2107');
  const dirtMid = hexToRgba('#78350f');
  const dirtLight = hexToRgba('#9a5018');
  const pebbleCol = hexToRgba('#94a3b8');
  atlas.drawTile(TileIndex.Dirt, (px, seed) => {
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const clod = fbmTile((x >> 1) * 2, (y >> 1) * 2, seed);
        const peb = hashTile(x >> 2, y >> 2, seed + 409);
        let col = clod < 0.5 ? mixRgba(dirtDark, dirtMid, clod * 2) : mixRgba(dirtMid, dirtLight, (clod - 0.5) * 2);
        if (peb > 0.945) col = mixRgba(col, pebbleCol, 0.72);
        else col = shadeRgba(col, 0.9 + hashTile(x, y, seed + 12) * 0.2);
        px(x, y, col);
      }
    }
  });

  // Farmland rich moist soil furrows
  atlas.drawTile(TileIndex.Farmland, (px, seed) => {
    const moist = hexToRgba('#3b1a06');
    const ridge = hexToRgba('#78350f');
    const hi = hexToRgba('#92400e');
    for (let y = 0; y < TILE_SIZE; y++) {
      const m = y % 12;
      for (let x = 0; x < TILE_SIZE; x++) {
        const g = 0.9 + hashTile(x, y, seed) * 0.2;
        if (m < 3) px(x, y, shadeRgba(moist, g));
        else if (m === 3 || m === 4) px(x, y, shadeRgba(hi, g));
        else px(x, y, shadeRgba(ridge, g));
      }
    }
  });

  // Grass Side & Irradiated Grass Side with organic overhanging turf + drop shadow
  const drawGrassSide = (idx: number, gDark: RGBA, gMid: RGBA, gBright: RGBA) => {
    atlas.drawTile(idx, (px, seed) => {
      for (let x = 0; x < TILE_SIZE; x++) {
        const overhang = 13 + Math.round(Math.sin(x * 0.35) * 4.5 + Math.cos(x * 0.75) * 2.2);
        for (let y = 0; y < TILE_SIZE; y++) {
          const g = 0.9 + hashTile(x, y, seed + 19) * 0.2;
          if (y < overhang) {
            const h = fbmTile(x, y, seed);
            let col = h < 0.5 ? mixRgba(gDark, gMid, h * 2) : mixRgba(gMid, gBright, (h - 0.5) * 2);
            if (y < 2) col = shadeRgba(col, 1.15);
            px(x, y, shadeRgba(col, g));
          } else if (y < overhang + 2) {
            px(x, y, shadeRgba(dirtDark, 0.75));
          } else {
            const clod = fbmTile((x >> 1) * 2, (y >> 1) * 2, seed + 77);
            let col = clod < 0.5 ? mixRgba(dirtDark, dirtMid, clod * 2) : mixRgba(dirtMid, dirtLight, (clod - 0.5) * 2);
            if (hashTile(x >> 2, y >> 2, seed + 511) > 0.95) col = mixRgba(col, pebbleCol, 0.65);
            px(x, y, shadeRgba(col, g));
          }
        }
      }
    });
  };
  drawGrassSide(TileIndex.GrassSide, grassDark, grassMid, grassBright);
  drawGrassSide(TileIndex.IrradiatedGrassSide, hexToRgba('#854d0e'), hexToRgba('#ca8a04'), hexToRgba('#facc15'));

  // 3. Stone (Krassman 3.0.0 EXACT texture: uniform light gray with crisp irregular darker-gray cracks/fissures)
  atlas.drawTile(TileIndex.Stone, (px, seed) => {
    const sLight = hexToRgba('#d1d5db');
    const sBase = hexToRgba('#c4cbd4');
    const sSubtle = hexToRgba('#b6bec9');
    const crackDark = hexToRgba('#64748b');
    const crackDeep = hexToRgba('#475569');
    const crackHi = hexToRgba('#e2e8f0');

    // Fill crisp uniform light gray pixel-art base (2x2 pixel grid)
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const bx = x >> 2;
        const by = y >> 2;
        const n = hashTile(bx, by, seed + 17);
        let col = n > 0.72 ? sLight : n < 0.25 ? sSubtle : sBase;
        if (x < 2 || y < 2) col = shadeRgba(col, 1.04);
        else if (x >= TILE_SIZE - 2 || y >= TILE_SIZE - 2) col = shadeRgba(col, 0.93);
        px(x, y, col);
      }
    }

    // Draw clean irregular pixel-art fracture lines (4x4 stepped pixel-art cracks)
    const drawCrackPath = (pts: Array<[number, number]>) => {
      for (let i = 0; i < pts.length - 1; i++) {
        let [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (let s = 0; s <= steps; s++) {
          const cx = Math.round(x0 + ((x1 - x0) * s) / Math.max(1, steps));
          const cy = Math.round(y0 + ((y1 - y0) * s) / Math.max(1, steps));
          for (let dy = 0; dy < 3; dy++) {
            for (let dx = 0; dx < 3; dx++) {
              const pxx = cx + dx;
              const pyy = cy + dy;
              px(pxx, pyy, dx === 1 && dy === 1 ? crackDeep : crackDark);
            }
          }
          // Subtle light highlight along lower edge of fissure
          px(cx + 1, cy + 3, crackHi);
        }
      }
    };

    // Irregular branching cracks across the light-gray stone block
    drawCrackPath([[6, 12], [18, 12], [24, 18], [38, 18], [46, 12], [56, 14]]);
    drawCrackPath([[24, 18], [22, 30], [14, 38], [6, 40]]);
    drawCrackPath([[38, 18], [44, 28], [40, 40], [52, 46], [58, 46]]);
    drawCrackPath([[18, 48], [28, 44], [36, 52], [44, 54]]);
  });

  atlas.drawTile(TileIndex.Cobble, (px, seed) => {
    const mortar = hexToRgba('#1e293b');
    const cMid = hexToRgba('#64748b');
    const cLight = hexToRgba('#94a3b8');
    const cDark = hexToRgba('#475569');
    for (let y = 0; y < TILE_SIZE; y++) {
      const row = Math.floor(y / 16);
      const ly = y % 16;
      for (let x = 0; x < TILE_SIZE; x++) {
        const lx = row % 2 === 0 ? x % 21 : (x + 10) % 21;
        const isMortar = ly <= 1 || lx <= 1;
        if (isMortar) {
          px(x, y, shadeRgba(mortar, 0.9 + hashTile(x, y, seed) * 0.2));
        } else {
          const n = fbmTile(x, y, seed + row * 19);
          let col = n < 0.5 ? mixRgba(cDark, cMid, n * 2) : mixRgba(cMid, cLight, (n - 0.5) * 2);
          if (ly <= 3 || lx <= 3) col = shadeRgba(col, 1.2);
          else if (ly >= 14 || lx >= 19) col = shadeRgba(col, 0.72);
          px(x, y, shadeRgba(col, 0.94 + hashTile(x, y, seed + 5) * 0.12));
        }
      }
    }
  });

  // 4. Wood Bark (flowing vertical bark ridges), Wood Top (growth rings) & Grained Planks
  const drawBark = (idx: number, darkHex: string, midHex: string, hiHex: string) => {
    const d = hexToRgba(darkHex);
    const m = hexToRgba(midHex);
    const l = hexToRgba(hiHex);
    atlas.drawTile(idx, (px, seed) => {
      for (let y = 0; y < TILE_SIZE; y++) {
        for (let x = 0; x < TILE_SIZE; x++) {
          const ridge = Math.sin(x * 0.58 + fbmTile(x * 0.3, y * 0.15, seed) * 4.2);
          const fiber = hashTile(x, y >> 1, seed + 99);
          let col = ridge < -0.25 ? d : ridge > 0.45 ? l : m;
          col = shadeRgba(col, 0.88 + fiber * 0.24);
          px(x, y, col);
        }
      }
    });
  };
  drawBark(TileIndex.WoodSide, '#3b1603', '#6b3410', '#92400e');
  drawBark(TileIndex.PineWood, '#1f0d03', '#3f1d0b', '#5c2b0c');
  drawBark(TileIndex.PalmWood, '#713f12', '#a16207', '#ca8a04');

  atlas.drawTile(TileIndex.WoodTop, (px, seed) => {
    const c = (TILE_SIZE - 1) / 2;
    const bark = hexToRgba('#451a03');
    const ringA = hexToRgba('#e59326');
    const ringB = hexToRgba('#b45309');
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const d = Math.hypot(x - c, y - c) + (fbmTile(x * 0.4, y * 0.4, seed) - 0.5) * 2.5;
        const g = 0.92 + hashTile(x, y, seed + 7) * 0.16;
        if (d > 27) px(x, y, shadeRgba(bark, g));
        else px(x, y, shadeRgba(Math.floor(d / 3.8) % 2 === 0 ? ringA : ringB, g));
      }
    }
  });

  atlas.drawTile(TileIndex.Planks, (px, seed) => {
    const groove = hexToRgba('#4a2007');
    const pDark = hexToRgba('#b45309');
    const pMid = hexToRgba('#d97706');
    const pLight = hexToRgba('#f5b041');
    for (let y = 0; y < TILE_SIZE; y++) {
      const row = Math.floor(y / 16);
      const ly = y % 16;
      for (let x = 0; x < TILE_SIZE; x++) {
        const seam = ly === 0 || (row % 2 === 0 && x === 31) || (row % 2 === 1 && (x === 0 || x === 63));
        if (seam) {
          px(x, y, groove);
        } else {
          const grain = fbmTile(x * 0.25, y * 1.4, seed + row * 41);
          let col = grain < 0.5 ? mixRgba(pDark, pMid, grain * 2) : mixRgba(pMid, pLight, (grain - 0.5) * 2);
          if (ly === 1 || ly === 2) col = shadeRgba(col, 1.15);
          else if (ly === 15) col = shadeRgba(col, 0.78);
          px(x, y, shadeRgba(col, 0.95 + hashTile(x, y, seed) * 0.1));
        }
      }
    }
  });

  // 5. Lush Detailed Foliage & Apple Leaves
  const drawFoliage = (idx: number, darkHex: string, midHex: string, hiHex: string, withApples = false) => {
    const d = hexToRgba(darkHex);
    const m = hexToRgba(midHex);
    const l = hexToRgba(hiHex);
    const apple = hexToRgba('#dc2626');
    const appleHi = hexToRgba('#fecaca');
    const apples = [
      [16, 18, 6.2],
      [46, 36, 6.5],
      [20, 48, 5.8],
    ];
    atlas.drawTile(idx, (px, seed) => {
      for (let y = 0; y < TILE_SIZE; y++) {
        for (let x = 0; x < TILE_SIZE; x++) {
          if (withApples) {
            let hitApple = false;
            for (const [ax, ay, ar] of apples) {
              const dist = Math.hypot(x - ax, y - ay);
              if (dist < ar) {
                px(x, y, x - ax < -1.5 && y - ay < -1.5 ? appleHi : shadeRgba(apple, 1 - dist / (ar * 2.4)));
                hitApple = true;
                break;
              }
            }
            if (hitApple) continue;
          }
          const cluster = fbmTile((x >> 1) * 2.5, (y >> 1) * 2.5, seed);
          const leaf = hashTile(x >> 2, y >> 2, seed + 19);
          let col = cluster < 0.45 ? mixRgba(d, m, cluster / 0.45) : mixRgba(m, l, (cluster - 0.45) / 0.55);
          if (leaf < 0.22) col = shadeRgba(col, 0.72);
          else if (leaf > 0.82) col = shadeRgba(col, 1.18);
          px(x, y, col);
        }
      }
    });
  };
  drawFoliage(TileIndex.Leaves, '#14532d', '#16a34a', '#4ade80', false);
  drawFoliage(TileIndex.AppleLeaves, '#14532d', '#16a34a', '#4ade80', true);
  drawFoliage(TileIndex.PineLeaves, '#042f2e', '#0f766e', '#5eead4', false);
  drawFoliage(TileIndex.PalmLeaves, '#365314', '#65a30d', '#a3e635', false);

  // 6. Sand (wind ripples + quartz grain), Snow & Translucent Ice
  atlas.drawTile(TileIndex.Sand, (px, seed) => {
    const sDark = hexToRgba('#d4a017');
    const sMid = hexToRgba('#facc15');
    const sLight = hexToRgba('#fef08a');
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const ripple = (Math.sin(y * 0.34 + Math.sin(x * 0.16) * 2.2) + 1) * 0.5;
        const g = hashTile(x, y, seed);
        let col = ripple < 0.5 ? mixRgba(sDark, sMid, ripple * 2) : mixRgba(sMid, sLight, (ripple - 0.5) * 2);
        if (g > 0.96) col = hexToRgba('#ffffff');
        else col = shadeRgba(col, 0.92 + g * 0.16);
        px(x, y, col);
      }
    }
  });
  drawMicroReliefBlock(atlas, TileIndex.Snow, '#f8fafc', '#dbeafe', '#ffffff', 0.12);

  atlas.drawTile(TileIndex.Ice, (px, seed) => {
    const iceBase = hexToRgba('#7dd3fc', 185);
    const iceHi = hexToRgba('#ffffff', 235);
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const streak =
          Math.abs(x - y) <= 2 ||
          Math.abs(x - y + 18) <= 1 ||
          Math.abs(x - y - 22) <= 1 ||
          x < 2 || y < 2 || x >= TILE_SIZE - 2 || y >= TILE_SIZE - 2;
        px(x, y, streak ? iceHi : shadeRgba(iceBase, 0.95 + hashTile(x >> 1, y >> 1, seed) * 0.1));
      }
    }
  });

  // 7. Ultra-Crisp Realistic Brick with mortar shadows & clay variation
  atlas.drawTile(TileIndex.Brick, (px, seed) => {
    const mortar = hexToRgba('#cbd5e1');
    const mortarShadow = hexToRgba('#94a3b8');
    const bDark = hexToRgba('#8f1d1d');
    const bMid = hexToRgba('#b91c1c');
    const bLight = hexToRgba('#dc2626');
    for (let y = 0; y < TILE_SIZE; y++) {
      const row = Math.floor(y / 16);
      const ly = y % 16;
      for (let x = 0; x < TILE_SIZE; x++) {
        const shift = row % 2 === 0 ? 0 : 16;
        const bx = (x + shift) % 32;
        const brickId = Math.floor((x + shift) / 32) + row * 7;
        if (ly < 2 || bx < 2) {
          px(x, y, ly === 0 || bx === 0 ? mortarShadow : mortar);
        } else {
          const tint = 0.88 + hashTile(brickId, row, seed) * 0.24;
          const n = fbmTile(x, y, seed + brickId * 13);
          let col = n < 0.5 ? mixRgba(bDark, bMid, n * 2) : mixRgba(bMid, bLight, (n - 0.5) * 2);
          col = shadeRgba(col, tint);
          if (ly === 2 || bx === 2) col = shadeRgba(col, 1.18);
          else if (ly === 15 || bx === 31) col = shadeRgba(col, 0.72);
          px(x, y, col);
        }
      }
    }
  });

  // 8. Realistic Glass with beveled frame & diagonal reflections
  atlas.drawTile(TileIndex.Glass, (px) => {
    const frame = hexToRgba('#bae6fd', 240);
    const frameInner = hexToRgba('#38bdf8', 175);
    const tint = hexToRgba('#7dd3fc', 64);
    const sheen = hexToRgba('#ffffff', 228);
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        if (x < 3 || y < 3 || x >= TILE_SIZE - 3 || y >= TILE_SIZE - 3) {
          px(x, y, frame);
        } else if (x === 3 || y === 3 || x === TILE_SIZE - 4 || y === TILE_SIZE - 4) {
          px(x, y, frameInner);
        } else if (
          (x + y >= 17 && x + y <= 21 && x >= 7 && x <= 26) ||
          (x + y >= 27 && x + y <= 29 && x >= 8 && x <= 32) ||
          (x + y >= 86 && x + y <= 90 && x >= 34 && x <= 56)
        ) {
          px(x, y, sheen);
        } else {
          px(x, y, tint);
        }
      }
    }
  });

  // 9. 2-Block-Tall Wooden Doors (64x64 with rich grain, 4 glass panes & vertical black handle)
  const doorWoodA = hexToRgba('#92400e');
  const doorWoodB = hexToRgba('#78350f');
  const doorFrame = hexToRgba('#3f1d0b');
  const doorHandle = hexToRgba('#09090b');
  const doorHandleHi = hexToRgba('#475569');

  atlas.drawTile(TileIndex.DoorClosed, (px, seed) => {
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const outer = x < 5 || x >= TILE_SIZE - 5 || y >= TILE_SIZE - 5;
        const panel = x >= 11 && x <= TILE_SIZE - 12 && y >= 10 && y <= TILE_SIZE - 11;
        const panelEdge = panel && (x <= 12 || x >= TILE_SIZE - 13 || y <= 11 || y >= TILE_SIZE - 12);
        const handle = x >= TILE_SIZE - 15 && x <= TILE_SIZE - 9 && y >= 4 && y <= 24;
        const g = 0.92 + hashTile(x >> 1, y >> 2, seed) * 0.16;
        if (handle) px(x, y, x <= TILE_SIZE - 14 ? doorHandleHi : doorHandle);
        else if (outer) px(x, y, shadeRgba(doorFrame, g));
        else if (panelEdge) px(x, y, shadeRgba(doorFrame, 1.1));
        else if (panel) px(x, y, shadeRgba(doorWoodB, g * 0.92));
        else px(x, y, shadeRgba(x % 10 < 2 ? doorWoodB : doorWoodA, g));
      }
    }
  });

  atlas.drawTile(TileIndex.DoorClosedTop, (px, seed) => {
    const pane = hexToRgba('#7dd3fc');
    const paneHi = hexToRgba('#e0f2fe');
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const outer = x < 5 || x >= TILE_SIZE - 5 || y < 5;
        const winBox = x >= 11 && x <= 52 && y >= 11 && y <= 52;
        const winMullion =
          winBox && (x <= 13 || x >= 50 || y <= 13 || y >= 50 || (x >= 30 && x <= 33) || (y >= 30 && y <= 33));
        const g = 0.92 + hashTile(x >> 1, y >> 2, seed) * 0.16;
        if (outer) px(x, y, shadeRgba(doorFrame, g));
        else if (winMullion) px(x, y, hexToRgba('#271206'));
        else if (winBox) px(x, y, (x + y) % 14 < 3 ? paneHi : pane);
        else px(x, y, shadeRgba(x % 10 < 2 ? doorWoodB : doorWoodA, g));
      }
    }
  });

  atlas.drawTile(TileIndex.DoorOpen, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        if (x < 8 || y >= TILE_SIZE - 4) px(x, y, x >= 6 ? doorFrame : doorWoodB);
  });
  atlas.drawTile(TileIndex.DoorOpenTop, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        if (x < 8 || y < 4) px(x, y, x >= 6 ? doorFrame : doorWoodB);
  });

  // Fence, Stairs, TorchBlock, Asphalt
  atlas.drawTile(TileIndex.Fence, (px) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        if ((x >= 25 && x <= 38) || (y >= 13 && y <= 21) || (y >= 41 && y <= 49))
          px(x, y, x === 25 || y === 13 || y === 41 ? hexToRgba('#b45309') : doorWoodB);
  });

  atlas.drawTile(TileIndex.Stairs, (px, seed) => {
    const stepA = hexToRgba('#94a3b8');
    const stepB = hexToRgba('#cbd5e1');
    const seam = hexToRgba('#1e293b');
    for (let y = 0; y < TILE_SIZE; y++) {
      const m = y % 16;
      for (let x = 0; x < TILE_SIZE; x++) {
        const g = 0.94 + hashTile(x, y, seed) * 0.12;
        if (m === 0) px(x, y, seam);
        else if (m <= 2) px(x, y, hexToRgba('#f1f5f9'));
        else px(x, y, shadeRgba(Math.floor(y / 16) % 2 === 0 ? stepA : stepB, g));
      }
    }
  });

  atlas.drawTile(TileIndex.TorchBlock, (px) => {
    const border = hexToRgba('#451a03');
    const glow = hexToRgba('#fef08a');
    const core = hexToRgba('#ffffff');
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        if (x < 5 || y < 5 || x >= TILE_SIZE - 5 || y >= TILE_SIZE - 5) px(x, y, border);
        else if (x >= 18 && x <= 45 && y >= 18 && y <= 45) px(x, y, core);
        else px(x, y, glow);
      }
  });

  atlas.drawTile(TileIndex.Asphalt, (px, seed) => {
    const aDark = hexToRgba('#0f172a');
    const aMid = hexToRgba('#1e293b');
    const aSpeck = hexToRgba('#334155');
    const stripe = hexToRgba('#facc15');
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        if (y >= 29 && y <= 34 && x >= 12 && x <= 51) {
          px(x, y, shadeRgba(stripe, 0.95 + hashTile(x, y, seed) * 0.1));
        } else {
          const r = hashTile(x, y, seed);
          px(x, y, r > 0.85 ? aSpeck : r < 0.2 ? aDark : aMid);
        }
      }
    }
  });

  // City Concrete Road (2.3.0): porous dark-gray concrete highway with crisp white center marking & curb grain
  atlas.drawTile(TileIndex.RoadConcrete, (px, seed) => {
    const base = hexToRgba('#334155');
    const dark = hexToRgba('#1e293b');
    const light = hexToRgba('#475569');
    const lineWhite = hexToRgba('#e2e8f0');
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        if (y >= 30 && y <= 33 && x >= 10 && x <= 53) {
          px(x, y, shadeRgba(lineWhite, 0.94 + hashTile(x, y, seed) * 0.08));
        } else {
          const n = fbmTile(x, y, seed);
          const g = hashTile(x, y, seed + 23);
          let col = n < 0.5 ? mixRgba(dark, base, n * 2) : mixRgba(base, light, (n - 0.5) * 2);
          col = shadeRgba(col, 0.92 + g * 0.16);
          if (y < 2 || y >= TILE_SIZE - 2) col = shadeRgba(col, 1.18); // subtle concrete road edge
          px(x, y, col);
        }
      }
    }
  });

  // City Concrete Legacy Blocks
  drawConcrete64(atlas, TileIndex.CityCyan, '#0284c7', '#38bdf8', '#075985');
  drawConcrete64(atlas, TileIndex.CityTerracotta, '#ea580c', '#fb923c', '#9a3412');
  drawConcrete64(atlas, TileIndex.CityWhite, '#f1f5f9', '#ffffff', '#cbd5e1');

  // FlowerRed
  atlas.drawTile(TileIndex.FlowerRed, (px) => {
    const stem = hexToRgba('#16a34a');
    const petal = hexToRgba('#f43f5e');
    const center = hexToRgba('#facc15');
    for (let y = 28; y < TILE_SIZE; y++) {
      px(31, y, stem); px(32, y, stem); px(33, y, hexToRgba('#15803d'));
    }
    for (let y = 10; y <= 32; y++)
      for (let x = 20; x <= 44; x++) {
        const d = Math.hypot(x - 32, y - 21);
        if (d <= 9.5) px(x, y, d < 3.6 ? center : petal);
      }
  });

  // Vault Iron/Lead Brushed Metal Panels with Rivets & Hazard Trim
  atlas.drawTile(TileIndex.VaultWall, (px, seed) => {
    const frame = hexToRgba('#1e293b');
    const steel = hexToRgba('#475569');
    const hi = hexToRgba('#64748b');
    const rivet = hexToRgba('#e2e8f0');
    const yellow = hexToRgba('#eab308');
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        if (x < 3 || y < 3 || x >= TILE_SIZE - 3 || y >= TILE_SIZE - 3) {
          px(x, y, frame);
        } else if (y >= 49 && y <= 54) {
          px(x, y, (x + y) % 14 < 7 ? yellow : frame);
        } else if ((Math.abs(x - 10) <= 1 || Math.abs(x - 53) <= 1) && (Math.abs(y - 10) <= 1 || Math.abs(y - 42) <= 1)) {
          px(x, y, rivet);
        } else {
          // Brushed horizontal metal grain
          const brush = fbmTile(x * 0.2, y * 1.4, seed);
          px(x, y, mixRgba(steel, hi, brush));
        }
      }
    }
  });

  atlas.drawTile(TileIndex.VaultFloor, (px, seed) => {
    const border = hexToRgba('#0f172a');
    const plate = hexToRgba('#334155');
    const tread = hexToRgba('#475569');
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        if (x < 2 || y < 2 || x >= TILE_SIZE - 2 || y >= TILE_SIZE - 2) px(x, y, border);
        else px(x, y, shadeRgba((x + y) % 10 < 2 ? tread : plate, 0.94 + hashTile(x, y, seed) * 0.12));
      }
  });

  drawMicroReliefBlock(atlas, TileIndex.VaultRusted, '#57534e', '#7c2d12', '#78716c', 0.28);

  atlas.drawTile(TileIndex.SiloHatch, (px) => {
    const yellow = hexToRgba('#eab308');
    const black = hexToRgba('#0f172a');
    const steel = hexToRgba('#475569');
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        if (x < 7 || y < 7 || x >= TILE_SIZE - 7 || y >= TILE_SIZE - 7) {
          px(x, y, (x + y) % 12 < 6 ? yellow : black);
        } else {
          px(x, y, x === 31 || x === 32 ? black : steel);
        }
      }
  });

  // 7 Minerals (Ores & Brushed Refined Blocks)
  drawOre64(atlas, TileIndex.UraniumOre, '#84cc16', '#d9f99d', '#4d7c0f');
  drawOre64(atlas, TileIndex.SaltpeterOre, '#fef08a', '#ffffff', '#ca8a04');
  drawOre64(atlas, TileIndex.IronOre, '#cbd5e1', '#ffffff', '#64748b');
  drawOre64(atlas, TileIndex.CoalOre, '#1e293b', '#475569', '#020617');
  drawOre64(atlas, TileIndex.GoldOre, '#facc15', '#fef9c3', '#a16207');
  drawOre64(atlas, TileIndex.DiamondOre, '#22d3ee', '#cffafe', '#0e7490');
  drawOre64(atlas, TileIndex.LeadOre, '#334155', '#64748b', '#0f172a');

  drawMicroReliefBlock(atlas, TileIndex.UraniumBlock, '#a3e635', '#4d7c0f', '#ecfccb', 0.18);
  drawMicroReliefBlock(atlas, TileIndex.SaltpeterBlock, '#fef08a', '#ca8a04', '#ffffff', 0.18);
  drawMicroReliefBlock(atlas, TileIndex.IronBlock, '#cbd5e1', '#64748b', '#ffffff', 0.16);
  drawMicroReliefBlock(atlas, TileIndex.CoalBlock, '#1e293b', '#020617', '#475569', 0.22);
  drawMicroReliefBlock(atlas, TileIndex.GoldBlock, '#facc15', '#a16207', '#fef9c3', 0.16);
  drawMicroReliefBlock(atlas, TileIndex.DiamondBlock, '#22d3ee', '#0e7490', '#cffafe', 0.16);
  drawMicroReliefBlock(atlas, TileIndex.LeadBlock, '#334155', '#0f172a', '#64748b', 0.18);

  // 8 Liquids
  drawLiquid64(atlas, TileIndex.Water, '#38bdf8', '#0284c7', '#e0f2fe', 192);
  drawLiquid64(atlas, TileIndex.PoisonLiquid, '#22c55e', '#15803d', '#bbf7d0', 210);
  drawLiquid64(atlas, TileIndex.RadioactiveLiquid, '#a3e635', '#65a30d', '#f7fee7', 255);
  drawLiquid64(atlas, TileIndex.Lava, '#f97316', '#dc2626', '#fef08a', 255);
  drawLiquid64(atlas, TileIndex.MilkLiquid, '#f8fafc', '#e2e8f0', '#ffffff', 240);
  drawLiquid64(atlas, TileIndex.Oil, '#0f172a', '#020617', '#475569', 242);
  drawLiquid64(atlas, TileIndex.Gasoline, '#fbbf24', '#d97706', '#fef3c7', 202);
  drawLiquid64(atlas, TileIndex.AppleJuice, '#f59e0b', '#b45309', '#fef08a', 195);

  // 5 Crops
  atlas.drawTile(TileIndex.CropSprout, (px) => {
    const g1 = hexToRgba('#4ade80');
    const g2 = hexToRgba('#22c55e');
    for (let y = 40; y < TILE_SIZE; y++) {
      for (const sx of [15, 32, 49]) {
        px(sx, y, g1); px(sx + 1, y, g2);
      }
    }
  });
  atlas.drawTile(TileIndex.CropMid, (px) => {
    const g1 = hexToRgba('#4ade80');
    const g2 = hexToRgba('#16a34a');
    for (let y = 20; y < TILE_SIZE; y++) {
      for (const sx of [13, 31, 49]) {
        px(sx, y, g1); px(sx + 1, y, g2); px(sx + 2, y, g2);
      }
    }
  });
  atlas.drawTile(TileIndex.CropWheatRipe, (px) => {
    const w1 = hexToRgba('#facc15');
    const w2 = hexToRgba('#ca8a04');
    for (let y = 8; y < TILE_SIZE; y++) {
      for (const sx of [10, 24, 38, 52]) {
        px(sx, y, y < 24 ? w1 : hexToRgba('#eab308'));
        px(sx + 1, y, w2);
        px(sx + 2, y, w2);
      }
    }
  });
  atlas.drawTile(TileIndex.CropBeetRipe, (px) => {
    const g = hexToRgba('#16a34a');
    const b = hexToRgba('#be123c');
    for (let y = 14; y < 46; y++) {
      px(20, y, g); px(21, y, g); px(42, y, g); px(43, y, g);
    }
    for (let y = 42; y < TILE_SIZE; y++)
      for (let x = 14; x <= 50; x++)
        if (Math.abs(x - 21) < 6 || Math.abs(x - 42) < 6) px(x, y, b);
  });
  atlas.drawTile(TileIndex.CropCarrotRipe, (px) => {
    const g = hexToRgba('#22c55e');
    const o = hexToRgba('#f97316');
    for (let y = 14; y < 42; y++) {
      px(20, y, g); px(21, y, g); px(42, y, g); px(43, y, g);
    }
    for (let y = 40; y < TILE_SIZE; y++)
      for (let x = 18; x <= 46; x++)
        if (Math.abs(x - 21) < 4 || Math.abs(x - 42) < 4) px(x, y, o);
  });
  atlas.drawTile(TileIndex.CropMelonSide, (px, seed) => {
    const mA = hexToRgba('#15803d');
    const mB = hexToRgba('#4ade80');
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        px(x, y, shadeRgba(x % 12 < 6 ? mA : mB, 0.92 + hashTile(x, y, seed) * 0.16));
  });
  drawMicroReliefBlock(atlas, TileIndex.CropMelonTop, '#16a34a', '#14532d', '#4ade80', 0.18);
  atlas.drawTile(TileIndex.CropPumpkinSide, (px, seed) => {
    const pA = hexToRgba('#c2410c');
    const pB = hexToRgba('#f97316');
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        px(x, y, shadeRgba(x % 16 < 2 ? pA : pB, 0.92 + hashTile(x, y, seed) * 0.16));
  });
  drawMicroReliefBlock(atlas, TileIndex.CropPumpkinTop, '#f97316', '#9a3412', '#fb923c', 0.18);

  // Explosives
  atlas.drawTile(TileIndex.TNTSide, (px) => {
    const white = hexToRgba('#f8fafc');
    const rA = hexToRgba('#b91c1c');
    const rB = hexToRgba('#ef4444');
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++)
        px(x, y, y >= 21 && y <= 42 ? white : x % 12 < 6 ? rA : rB);
  });
  drawMicroReliefBlock(atlas, TileIndex.TNTTop, '#dc2626', '#991b1b', '#fca5a5', 0.18);
  // 3.0.0 EXACT Nuclear Bomb Texture:
  // Thick medium-gray outer border, thin black inner frame, interior yellow radiation hourglass/trefoil
  // (yellow top wedge, yellow center, yellow bottom-left & bottom-right squares, gray side triangles),
  // and two small vertical red stripes on the left and right outer gray borders!
  atlas.drawTile(TileIndex.NukeBomb, (px) => {
    const grayBorder = hexToRgba('#8b939e');
    const grayBorderHi = hexToRgba('#9ca3af');
    const grayBorderLo = hexToRgba('#6b7280');
    const black = hexToRgba('#0f172a');
    const yellow = hexToRgba('#facc15');
    const yellowHi = hexToRgba('#fde047');
    const sideGray = hexToRgba('#64748b');
    const redStripe = hexToRgba('#dc2626');

    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const inOuterBorder = x < 7 || y < 7 || x >= TILE_SIZE - 7 || y >= TILE_SIZE - 7;
        if (inOuterBorder) {
          // Two small vertical red stripes on the left and right outer gray borders
          const leftRed = x >= 2 && x <= 4 && y >= 22 && y <= 41;
          const rightRed = x >= TILE_SIZE - 5 && x <= TILE_SIZE - 3 && y >= 22 && y <= 41;
          if (leftRed || rightRed) {
            px(x, y, redStripe);
          } else if (x === 0 || y === 0) {
            px(x, y, grayBorderHi);
          } else if (x === TILE_SIZE - 1 || y === TILE_SIZE - 1) {
            px(x, y, grayBorderLo);
          } else {
            px(x, y, grayBorder);
          }
          continue;
        }

        // Thin black inner frame (7..8 and 55..56)
        const inBlackFrame = x < 9 || y < 9 || x >= TILE_SIZE - 9 || y >= TILE_SIZE - 9;
        if (inBlackFrame) {
          px(x, y, black);
          continue;
        }

        // Interior (9..54 => 46x46)
        const dx = x - 31.5;
        const dy = y - 31.5;
        const distCenter = Math.hypot(dx, dy);

        // Center yellow radiation core
        if (distCenter <= 6.5) {
          px(x, y, distCenter <= 3.2 ? yellowHi : yellow);
          continue;
        }

        // Top yellow wedge/triangle pointing down to center
        const inTopWedge = dy < -2 && Math.abs(dx) <= Math.abs(dy) * 0.95 + 3;
        // Bottom-left and bottom-right yellow corner blocks
        const inBotLeft = x >= 10 && x <= 25 && y >= 39 && y <= 53;
        const inBotRight = x >= 38 && x <= 53 && y >= 39 && y <= 53;

        if (inTopWedge || inBotLeft || inBotRight) {
          px(x, y, (x + y) % 16 === 0 ? yellowHi : yellow);
        } else if (Math.abs(dx) > Math.abs(dy) * 0.85) {
          // Lateral gray triangles on left and right
          px(x, y, sideGray);
        } else {
          // Dark separator between bottom yellow squares and core
          px(x, y, black);
        }
      }
    }
  });

  // 20 Custom Block Slots (80..99)
  for (let i = 0; i < 20; i++) {
    drawMicroReliefBlock(atlas, TileIndex.Custom1 + i, '#38bdf8', '#0284c7', '#bae6fd', 0.14);
  }

  // 16 Realistic Porous Colored Concretes (100..115)
  drawConcrete64(atlas, TileIndex.ConcreteYellow, '#eab308', '#fde047', '#ca8a04');
  drawConcrete64(atlas, TileIndex.ConcretePurple, '#7e22ce', '#a855f7', '#581c87');
  drawConcrete64(atlas, TileIndex.ConcreteRed, '#dc2626', '#f87171', '#991b1b');
  drawConcrete64(atlas, TileIndex.ConcreteOrange, '#ea580c', '#fb923c', '#9a3412');
  drawConcrete64(atlas, TileIndex.ConcreteWhite, '#f1f5f9', '#ffffff', '#cbd5e1');
  drawConcrete64(atlas, TileIndex.ConcreteBlack, '#18181b', '#3f3f46', '#09090b');
  drawConcrete64(atlas, TileIndex.ConcreteGray, '#52525b', '#71717a', '#3f3f46');
  drawConcrete64(atlas, TileIndex.ConcreteLightGray, '#a1a1aa', '#d4d4d8', '#71717a');
  drawConcrete64(atlas, TileIndex.ConcreteBlue, '#2563eb', '#60a5fa', '#1e40af');
  drawConcrete64(atlas, TileIndex.ConcreteLightBlue, '#38bdf8', '#7dd3fc', '#0284c7');
  drawConcrete64(atlas, TileIndex.ConcreteCyan, '#0891b2', '#22d3ee', '#155e75');
  drawConcrete64(atlas, TileIndex.ConcreteGreen, '#15803d', '#22c55e', '#14532d');
  drawConcrete64(atlas, TileIndex.ConcreteLime, '#65a30d', '#a3e635', '#3f6212');
  drawConcrete64(atlas, TileIndex.ConcretePink, '#ec4899', '#f9a8d4', '#be185d');
  drawConcrete64(atlas, TileIndex.ConcreteMagenta, '#c026d3', '#e879f9', '#86198f');
  drawConcrete64(atlas, TileIndex.ConcreteBrown, '#78350f', '#b45309', '#451a03');

  // 2.3.0 DEDICATED CRAFTING TABLE:
  // Side: Brown oak wood with dark gray hammer/tool on LEFT & yellow ruler/tool with dark handle on RIGHT!
  atlas.drawTile(TileIndex.CraftingTableSide, (px, seed) => {
    const woodDark = hexToRgba('#5c2e0e');
    const woodMid = hexToRgba('#8c4a1c');
    const woodLight = hexToRgba('#a85d24');
    const ironDark = hexToRgba('#334155');
    const ironHi = hexToRgba('#64748b');
    const handleDark = hexToRgba('#1e293b');
    const yellowTool = hexToRgba('#facc15');
    const yellowEdge = hexToRgba('#ca8a04');

    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        // Base brown wood planks + frame
        const border = x < 4 || x >= TILE_SIZE - 4 || y < 5 || y >= TILE_SIZE - 4;
        const seam = x === 31 || y === 12;
        const g = 0.92 + fbmTile(x * 0.25, y * 1.1, seed) * 0.16;
        let col = border || seam ? woodDark : y < 12 ? woodLight : woodMid;
        col = shadeRgba(col, g);

        // LEFT TOOL: Dark gray hammer hanging vertically (head at top x=10..24, y=18..25; handle x=15..19, y=25..50)
        const hammerHead = x >= 10 && x <= 25 && y >= 17 && y <= 25;
        const hammerShaft = x >= 16 && x <= 19 && y >= 25 && y <= 50;
        if (hammerHead) {
          col = y <= 19 ? ironHi : ironDark;
        } else if (hammerShaft) {
          col = x === 16 ? hexToRgba('#475569') : handleDark;
        }

        // RIGHT TOOL: Yellow saw/ruler blade (x=39..48, y=26..51) with dark handle at top (x=38..50, y=17..25)
        const yellowHandle = x >= 38 && x <= 50 && y >= 17 && y <= 25;
        const yellowBlade = x >= 40 && x <= 48 && y >= 26 && y <= 51;
        if (yellowHandle) {
          const hole = x >= 41 && x <= 47 && y >= 20 && y <= 22;
          if (!hole) col = y <= 19 ? ironHi : handleDark;
        } else if (yellowBlade) {
          const tick = y % 5 === 0 && x >= 45;
          col = tick ? handleDark : x === 40 || x === 48 ? yellowEdge : yellowTool;
        }

        px(x, y, col);
      }
    }
  });

  // Top: 3x3 inlaid brown crafting grid
  atlas.drawTile(TileIndex.CraftingTableTop, (px, seed) => {
    const frame = hexToRgba('#4a2007');
    const wood = hexToRgba('#a85d24');
    const slot = hexToRgba('#c47435');
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const border = x < 5 || y < 5 || x >= TILE_SIZE - 5 || y >= TILE_SIZE - 5;
        const gridLine =
          !border &&
          (Math.abs(x - 22) <= 1 || Math.abs(x - 41) <= 1 || Math.abs(y - 22) <= 1 || Math.abs(y - 41) <= 1);
        const g = 0.92 + hashTile(x >> 1, y >> 1, seed) * 0.16;
        if (border) px(x, y, shadeRgba(frame, g));
        else if (gridLine) px(x, y, frame);
        else px(x, y, shadeRgba((x + y) % 3 === 0 ? wood : slot, g));
      }
    }
  });

  // 3.0.0: 9 Additional Colored Flowers (120..128)
  const drawFlowerTile = (idx: number, petalHex: string, centerHex: string, style: number) => {
    const stem = hexToRgba('#16a34a');
    const stemDark = hexToRgba('#15803d');
    const leaf = hexToRgba('#22c55e');
    const petal = hexToRgba(petalHex);
    const petalHi = shadeRgba(petal, 1.18);
    const center = hexToRgba(centerHex);
    atlas.drawTile(idx, (px) => {
      // Stem + leaves
      for (let y = 26; y < TILE_SIZE; y++) {
        px(31, y, stem);
        px(32, y, stem);
        px(33, y, stemDark);
      }
      for (let i = 0; i < 9; i++) {
        px(23 + i, 44 - Math.floor(i / 2), leaf);
        px(23 + i, 45 - Math.floor(i / 2), stemDark);
        px(34 + i, 50 - Math.floor(i / 2), leaf);
        px(34 + i, 51 - Math.floor(i / 2), stemDark);
      }
      // Blossom shape variations
      for (let y = 8; y <= 34; y++) {
        for (let x = 18; x <= 46; x++) {
          const dx = x - 32;
          const dy = y - 20;
          const d = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          const petals = style % 2 === 0 ? 5 : 6;
          const rim = 8.5 + Math.cos(ang * petals) * 3.0;
          if (d <= rim) {
            px(x, y, d < 3.6 ? center : d < rim - 2.2 ? petalHi : petal);
          }
        }
      }
    });
  };
  drawFlowerTile(TileIndex.FlowerYellow, '#facc15', '#92400e', 0);
  drawFlowerTile(TileIndex.FlowerBlue, '#3b82f6', '#fef08a', 1);
  drawFlowerTile(TileIndex.FlowerPurple, '#9333ea', '#fde047', 0);
  drawFlowerTile(TileIndex.FlowerOrange, '#f97316', '#fef08a', 1);
  drawFlowerTile(TileIndex.FlowerPink, '#f472b6', '#ffffff', 0);
  drawFlowerTile(TileIndex.FlowerWhite, '#f8fafc', '#facc15', 1);
  drawFlowerTile(TileIndex.FlowerCyan, '#06b6d4', '#e0f2fe', 0);
  drawFlowerTile(TileIndex.FlowerMagenta, '#d946ef', '#fef08a', 1);
  drawFlowerTile(TileIndex.FlowerBlack, '#1e293b', '#ef4444', 0);

  // Wool (soft woven white wool block)
  drawMicroReliefBlock(atlas, TileIndex.Wool, '#f1f5f9', '#cbd5e1', '#ffffff', 0.16);

  // 3.0.0 Custom Vehicle Parts: Wheel, Large Wheel, Driver Seat, Engine
  const drawWheelTile = (idx: number, rimRadius: number) => {
    const tire = hexToRgba('#111827');
    const tireTread = hexToRgba('#1f2937');
    const rim = hexToRgba('#cbd5e1');
    const rimDark = hexToRgba('#64748b');
    const hub = hexToRgba('#0f172a');
    atlas.drawTile(idx, (px) => {
      for (let y = 0; y < TILE_SIZE; y++) {
        for (let x = 0; x < TILE_SIZE; x++) {
          const d = Math.hypot(x - 31.5, y - 31.5);
          if (d < 5) px(x, y, hub);
          else if (d < rimRadius) {
            const spoke = Math.abs(x - 31.5) < 3 || Math.abs(y - 31.5) < 3;
            px(x, y, spoke ? rim : rimDark);
          } else if (d < 29) {
            px(x, y, (x + y) % 6 < 2 ? tireTread : tire);
          } else {
            px(x, y, hexToRgba('#09090b'));
          }
        }
      }
    });
  };
  drawWheelTile(TileIndex.VehicleWheel, 14);
  drawWheelTile(TileIndex.VehicleWheelLarge, 18);

  // Vehicle Driver Seat (red racing cushion + dark steering wheel icon)
  atlas.drawTile(TileIndex.VehicleSeat, (px) => {
    const frame = hexToRgba('#1e293b');
    const seatRed = hexToRgba('#dc2626');
    const seatDark = hexToRgba('#991b1b');
    const wheelRing = hexToRgba('#0f172a');
    const chrome = hexToRgba('#e2e8f0');
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        if (x < 5 || y < 5 || x >= TILE_SIZE - 5 || y >= TILE_SIZE - 5) {
          px(x, y, frame);
        } else {
          const d = Math.hypot(x - 31.5, y - 31.5);
          if (d >= 11 && d <= 16) px(x, y, wheelRing);
          else if (d < 5) px(x, y, chrome);
          else if (d < 11 && (Math.abs(y - 31.5) < 2.5 || (y > 31 && Math.abs(x - 31.5) < 2.5))) px(x, y, wheelRing);
          else px(x, y, y % 8 < 2 ? seatDark : seatRed);
        }
      }
    }
  });

  // Vehicle Engine (brushed steel block with exhaust pipes & yellow hazard strip)
  atlas.drawTile(TileIndex.VehicleEngine, (px, seed) => {
    const steel = hexToRgba('#475569');
    const hi = hexToRgba('#94a3b8');
    const dark = hexToRgba('#1e293b');
    const yellow = hexToRgba('#facc15');
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        if (x < 4 || y < 4 || x >= TILE_SIZE - 4 || y >= TILE_SIZE - 4) px(x, y, dark);
        else if (y >= 46 && y <= 52) px(x, y, (x + y) % 10 < 5 ? yellow : dark);
        else if (y >= 12 && y <= 38 && x % 10 < 4) px(x, y, dark);
        else px(x, y, shadeRgba(x % 10 === 4 ? hi : steel, 0.94 + hashTile(x, y, seed) * 0.12));
      }
    }
  });

  // Commit entire 640x896 ImageData to canvas in one single blit!
  ctx.putImageData(atlas.imageData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapLinearFilter;
  texture.generateMipmaps = true;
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
  pCtx.imageSmoothingEnabled = false;

  const refreshPreview = (bId: BlockId, tIdx: number) => {
    const col = tIdx % ATLAS_COLS;
    const row = Math.floor(tIdx / ATLAS_COLS);
    pCtx.clearRect(0, 0, 32, 32);
    pCtx.drawImage(canvas, col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE, 0, 0, 32, 32);
    tilePreviews.set(bId, pCanvas.toDataURL());
  };

  for (let b = 1; b <= BlockId.VehicleEngine; b++) {
    refreshPreview(b as BlockId, getTileForFace(b as BlockId, 'side'));
  }

  // Native 34x34 Block Creator rendering onto 64x64 atlas tile (with legacy 16x16 support!)
  const updateCustomBlockTile = (def: CustomBlockDef) => {
    if (!def || !Array.isArray(def.pixels) || def.pixels.length === 0) return;
    const tIdx = TileIndex.Custom1 + def.slot;
    const ox = (tIdx % ATLAS_COLS) * TILE_SIZE;
    const oy = Math.floor(tIdx / ATLAS_COLS) * TILE_SIZE;
    const srcGrid =
      def.gridSize ||
      (def.pixels.length >= 34 * 34 ? 34 : Math.max(1, Math.round(Math.sqrt(def.pixels.length))));

    for (let y = 0; y < TILE_SIZE; y++) {
      const sy = Math.min(srcGrid - 1, Math.floor((y * srcGrid) / TILE_SIZE));
      for (let x = 0; x < TILE_SIZE; x++) {
        const sx = Math.min(srcGrid - 1, Math.floor((x * srcGrid) / TILE_SIZE));
        ctx.fillStyle = def.pixels[sy * srcGrid + sx] || '#ffffff';
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
    texture.needsUpdate = true;
    refreshPreview(def.blockId, tIdx);
  };

  return { canvas, opaqueMaterial, transparentMaterial, emissiveMaterial, tilePreviews, updateCustomBlockTile };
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
    case BlockId.RoadConcrete: return TileIndex.RoadConcrete;
    case BlockId.CraftingTable:
      return faceDir === 'top' ? TileIndex.CraftingTableTop : faceDir === 'bottom' ? TileIndex.Planks : TileIndex.CraftingTableSide;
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
    case BlockId.FlowerYellow: return TileIndex.FlowerYellow;
    case BlockId.FlowerBlue: return TileIndex.FlowerBlue;
    case BlockId.FlowerPurple: return TileIndex.FlowerPurple;
    case BlockId.FlowerOrange: return TileIndex.FlowerOrange;
    case BlockId.FlowerPink: return TileIndex.FlowerPink;
    case BlockId.FlowerWhite: return TileIndex.FlowerWhite;
    case BlockId.FlowerCyan: return TileIndex.FlowerCyan;
    case BlockId.FlowerMagenta: return TileIndex.FlowerMagenta;
    case BlockId.FlowerBlack: return TileIndex.FlowerBlack;
    case BlockId.Wool: return TileIndex.Wool;
    case BlockId.VehicleWheel: return TileIndex.VehicleWheel;
    case BlockId.VehicleWheelLarge: return TileIndex.VehicleWheelLarge;
    case BlockId.VehicleSeat: return TileIndex.VehicleSeat;
    case BlockId.VehicleEngine: return TileIndex.VehicleEngine;
    default:
      if (block >= BlockId.Custom1 && block <= BlockId.Custom20) {
        return TileIndex.Custom1 + (block - BlockId.Custom1);
      }
      return TileIndex.Stone;
  }
}
