import * as THREE from 'three';
import { BlockId, CustomBlockDef } from '../types';

/**
 * Modern vibrant 16x16 procedural voxel texture atlas (8x8 = 64 tile slots, 128x128 px).
 * Includes all 7 mandatory minerals (ores & blocks), 5 liquids, vault/city blocks, and 8 Custom Block slots.
 */
export const ATLAS_COLS = 8;
export const ATLAS_ROWS = 8;
const TILE_SIZE = 16;

export enum TileIndex {
  GrassTop = 0,
  GrassSide = 1,
  Dirt = 2,
  Stone = 3,
  Cobble = 4,
  WoodSide = 5,
  WoodTop = 6,
  Planks = 7,
  Leaves = 8,
  Sand = 9,
  Snow = 10,
  Ice = 11,
  Brick = 12,
  Glass = 13,
  DoorClosed = 14,
  DoorOpen = 15,
  Fence = 16,
  Stairs = 17,
  TorchBlock = 18,
  Asphalt = 19,
  VaultWall = 20,
  VaultRusted = 21,
  FlowerRed = 22,
  // 7 Minerals (Ores)
  UraniumOre = 23,
  SaltpeterOre = 24,
  IronOre = 25,
  CoalOre = 26,
  GoldOre = 27,
  DiamondOre = 28,
  LeadOre = 29,
  // 7 Minerals (Blocks)
  UraniumBlock = 30,
  SaltpeterBlock = 31,
  IronBlock = 32,
  CoalBlock = 33,
  GoldBlock = 34,
  DiamondBlock = 35,
  LeadBlock = 36,
  // 5 Liquids
  Water = 37,
  Lava = 38,
  Oil = 39,
  Gasoline = 40,
  AppleJuice = 41,
  // Explosives
  TNTSide = 42,
  TNTTop = 43,
  NukeBomb = 44,
  // 8 Custom kid-drawn slots (56..63)
  Custom1 = 56,
  Custom2 = 57,
  Custom3 = 58,
  Custom4 = 59,
  Custom5 = 60,
  Custom6 = 61,
  Custom7 = 62,
  Custom8 = 63,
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
  tileIdx: TileIndex,
  painter: (px: (x: number, y: number, c: string) => void, rand: () => number) => void
) {
  const ox = (tileIdx % ATLAS_COLS) * TILE_SIZE;
  const oy = Math.floor(tileIdx / ATLAS_COLS) * TILE_SIZE;
  const rand = seededRand((tileIdx + 1) * 7919);
  const px = (x: number, y: number, c: string) => {
    if (x < 0 || x >= 16 || y < 0 || y >= 16) return;
    ctx.fillStyle = c;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  };
  painter(px, rand);
}

function drawNoise(ctx: CanvasRenderingContext2D, idx: TileIndex, tones: string[], border?: string) {
  drawTile(ctx, idx, (px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (border && (x === 0 || y === 0 || x === 15 || y === 15)) px(x, y, border);
        else px(x, y, tones[Math.floor(rand() * tones.length)]);
      }
    }
  });
}

function drawOre(ctx: CanvasRenderingContext2D, idx: TileIndex, gemColors: string[]) {
  drawTile(ctx, idx, (px, rand) => {
    const stone = ['#64748b', '#7b8aa0', '#94a3b8', '#526075'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const isVein =
          ((x >= 2 && x <= 5 && y >= 2 && y <= 4) ||
            (x >= 9 && x <= 13 && y >= 5 && y <= 8) ||
            (x >= 4 && x <= 8 && y >= 10 && y <= 13)) &&
          rand() > 0.32;
        px(x, y, isVein ? gemColors[Math.floor(rand() * gemColors.length)] : stone[Math.floor(rand() * stone.length)]);
      }
    }
  });
}

function drawLiquid(ctx: CanvasRenderingContext2D, idx: TileIndex, tones: string[], highlight: string) {
  drawTile(ctx, idx, (px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const wave = (y === 3 || y === 10) && (x + y) % 5 < 2;
        px(x, y, wave ? highlight : tones[Math.floor(rand() * tones.length)]);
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

  drawNoise(ctx, TileIndex.GrassTop, ['#4ade80', '#22c55e', '#16a34a', '#34d399']);
  drawNoise(ctx, TileIndex.Dirt, ['#78350f', '#92400e', '#713f12', '#6b3410']);

  drawTile(ctx, TileIndex.GrassSide, (px, rand) => {
    const dirt = ['#78350f', '#92400e', '#713f12'];
    const grass = ['#22c55e', '#16a34a', '#4ade80'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, y < 4 || (y === 4 && rand() > 0.45) ? grass[Math.floor(rand() * grass.length)] : dirt[Math.floor(rand() * dirt.length)]);
  });

  drawNoise(ctx, TileIndex.Stone, ['#94a3b8', '#64748b', '#7b8aa0', '#cbd5e1']);

  drawTile(ctx, TileIndex.Cobble, (px, rand) => {
    const tones = ['#64748b', '#475569', '#94a3b8'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const mortar = y % 5 === 0 || (Math.floor(y / 5) % 2 === 0 ? x % 6 === 0 : (x + 3) % 6 === 0);
        px(x, y, mortar ? '#334155' : tones[Math.floor(rand() * tones.length)]);
      }
  });

  drawTile(ctx, TileIndex.WoodSide, (px, rand) => {
    const tones = ['#5c2e0e', '#78350f', '#451a03', '#6b3410'];
    for (let x = 0; x < 16; x++)
      for (let y = 0; y < 16; y++)
        px(x, y, rand() > 0.78 ? tones[Math.floor(rand() * tones.length)] : tones[x % tones.length]);
  });

  drawTile(ctx, TileIndex.WoodTop, (px) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
        px(x, y, d > 6.5 ? '#451a03' : Math.floor(d) % 2 === 0 ? '#d97706' : '#b45309');
      }
  });

  drawTile(ctx, TileIndex.Planks, (px, rand) => {
    const tones = ['#d97706', '#b45309', '#c26a08', '#e59326'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, y % 4 === 0 ? '#78350f' : tones[Math.floor(rand() * tones.length)]);
  });

  drawNoise(ctx, TileIndex.Leaves, ['#15803d', '#166534', '#22c55e', '#14532d']);
  drawNoise(ctx, TileIndex.Sand, ['#fde047', '#facc15', '#fef08a', '#eab308']);
  drawNoise(ctx, TileIndex.Snow, ['#ffffff', '#f8fafc', '#e2e8f0', '#f1f5f9']);

  drawTile(ctx, TileIndex.Ice, (px) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, x === y || x + 4 === y ? 'rgba(255,255,255,0.85)' : 'rgba(147,197,253,0.72)');
  });

  drawTile(ctx, TileIndex.Brick, (px, rand) => {
    const tones = ['#b91c1c', '#991b1b', '#dc2626'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const m = y % 4 === 0 || (Math.floor(y / 4) % 2 === 0 ? x % 8 === 0 : (x + 4) % 8 === 0);
        px(x, y, m ? '#e2e8f0' : tones[Math.floor(rand() * tones.length)]);
      }
  });

  drawTile(ctx, TileIndex.Glass, (px) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        if (x === 0 || y === 0 || x === 15 || y === 15) px(x, y, 'rgba(224,242,254,0.95)');
        else if ((x === 3 && y === 3) || (x === 4 && y === 2)) px(x, y, 'rgba(255,255,255,0.9)');
        else px(x, y, 'rgba(186,230,253,0.22)');
      }
  });

  drawTile(ctx, TileIndex.DoorClosed, (px) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        if (x === 0 || x === 15 || y === 0 || y === 15) px(x, y, '#451a03');
        else if (x >= 4 && x <= 11 && y >= 2 && y <= 6) px(x, y, '#bae6fd');
        else if (x === 12 && (y === 9 || y === 10)) px(x, y, '#facc15');
        else px(x, y, x % 4 === 0 ? '#78350f' : '#92400e');
      }
  });

  drawTile(ctx, TileIndex.DoorOpen, (px) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        if (x < 3 || y === 0 || y === 15) px(x, y, '#78350f');
  });

  drawTile(ctx, TileIndex.Fence, (px) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        if ((x >= 6 && x <= 9) || y === 4 || y === 5 || y === 10 || y === 11) px(x, y, '#92400e');
  });

  drawTile(ctx, TileIndex.Stairs, (px) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, y % 4 === 0 ? '#475569' : Math.floor(y / 4) % 2 === 0 ? '#94a3b8' : '#cbd5e1');
  });

  drawTile(ctx, TileIndex.TorchBlock, (px) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        if (x < 2 || y < 2 || x > 13 || y > 13) px(x, y, '#451a03');
        else if (x >= 5 && x <= 10 && y >= 5 && y <= 10) px(x, y, '#ffffff');
        else px(x, y, '#fef08a');
      }
  });

  drawTile(ctx, TileIndex.Asphalt, (px, rand) => {
    const tones = ['#1e293b', '#0f172a', '#334155'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, (y === 7 || y === 8) && x >= 4 && x <= 11 ? '#facc15' : tones[Math.floor(rand() * tones.length)]);
  });

  // Vault / Shelter Steel Walls (clean vs rusted abandoned)
  drawTile(ctx, TileIndex.VaultWall, (px, rand) => {
    const tones = ['#475569', '#64748b', '#334155'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        if (x === 0 || y === 0 || x === 15 || y === 15) px(x, y, '#1e293b');
        else if (y === 12 || y === 13) px(x, y, x % 4 < 2 ? '#eab308' : '#1e293b');
        else px(x, y, tones[Math.floor(rand() * tones.length)]);
      }
  });

  drawTile(ctx, TileIndex.VaultRusted, (px, rand) => {
    const tones = ['#57534e', '#7c2d12', '#44403c', '#9a3412'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, x === 0 || y === 0 ? '#292524' : tones[Math.floor(rand() * tones.length)]);
  });

  drawTile(ctx, TileIndex.FlowerRed, (px) => {
    for (let y = 7; y < 16; y++) px(7, y, '#16a34a');
    for (let y = 3; y <= 7; y++)
      for (let x = 5; x <= 9; x++)
        if (Math.hypot(x - 7, y - 5) <= 2.3) px(x, y, x === 7 && y === 5 ? '#facc15' : '#f43f5e');
  });

  // 7 MANDATORY MINERALS (ORES)
  drawOre(ctx, TileIndex.UraniumOre, ['#84cc16', '#a3e635', '#bef264']);
  drawOre(ctx, TileIndex.SaltpeterOre, ['#fef9c3', '#fde68a', '#ffffff']);
  drawOre(ctx, TileIndex.IronOre, ['#e2e8f0', '#cbd5e1', '#d6d3d1']);
  drawOre(ctx, TileIndex.CoalOre, ['#0f172a', '#1e293b', '#020617']);
  drawOre(ctx, TileIndex.GoldOre, ['#facc15', '#eab308', '#fef08a']);
  drawOre(ctx, TileIndex.DiamondOre, ['#22d3ee', '#06b6d4', '#67e8f9']);
  drawOre(ctx, TileIndex.LeadOre, ['#334155', '#1e293b', '#475569']);

  // 7 MANDATORY MINERALS (REFINED BLOCKS)
  drawNoise(ctx, TileIndex.UraniumBlock, ['#84cc16', '#a3e635', '#bef264'], '#4d7c0f');
  drawNoise(ctx, TileIndex.SaltpeterBlock, ['#fef9c3', '#fef08a', '#ffffff'], '#d97706');
  drawNoise(ctx, TileIndex.IronBlock, ['#e2e8f0', '#cbd5e1', '#f8fafc'], '#94a3b8');
  drawNoise(ctx, TileIndex.CoalBlock, ['#0f172a', '#1e293b', '#334155'], '#020617');
  drawNoise(ctx, TileIndex.GoldBlock, ['#facc15', '#eab308', '#fde047'], '#ca8a04');
  drawNoise(ctx, TileIndex.DiamondBlock, ['#22d3ee', '#06b6d4', '#67e8f9'], '#0891b2');
  drawNoise(ctx, TileIndex.LeadBlock, ['#334155', '#475569', '#1e293b'], '#0f172a');

  // 5 MANDATORY LIQUIDS
  drawLiquid(ctx, TileIndex.Water, ['rgba(14,165,233,0.74)', 'rgba(56,189,248,0.74)'], 'rgba(224,242,254,0.88)');
  drawLiquid(ctx, TileIndex.Lava, ['#f97316', '#ea580c', '#dc2626'], '#fef08a');
  drawLiquid(ctx, TileIndex.Oil, ['rgba(15,23,42,0.92)', 'rgba(2,6,23,0.95)'], 'rgba(71,85,105,0.75)');
  drawLiquid(ctx, TileIndex.Gasoline, ['rgba(251,191,36,0.78)', 'rgba(245,158,11,0.78)'], 'rgba(254,243,199,0.92)');
  drawLiquid(ctx, TileIndex.AppleJuice, ['rgba(245,158,11,0.72)', 'rgba(217,119,6,0.72)'], 'rgba(254,240,138,0.9)');

  // EXPLOSIVES
  drawTile(ctx, TileIndex.TNTSide, (px) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, y >= 5 && y <= 10 ? '#f8fafc' : x % 3 === 0 ? '#b91c1c' : '#ef4444');
    for (let x = 2; x <= 4; x++) px(x, 6, '#0f172a');
    for (let y = 6; y <= 9; y++) px(3, y, '#0f172a');
    for (let y = 6; y <= 9; y++) {
      px(6, y, '#0f172a');
      px(9, y, '#0f172a');
    }
    px(7, 7, '#0f172a');
    px(8, 8, '#0f172a');
    for (let x = 11; x <= 13; x++) px(x, 6, '#0f172a');
    for (let y = 6; y <= 9; y++) px(12, y, '#0f172a');
  });

  drawTile(ctx, TileIndex.TNTTop, (px) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, x === 0 || y === 0 || x === 15 || y === 15 ? '#991b1b' : '#ef4444');
    px(7, 7, '#1e293b');
    px(8, 7, '#facc15');
  });

  drawTile(ctx, TileIndex.NukeBomb, (px) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const b = x < 2 || y < 2 || x > 13 || y > 13;
        px(x, y, b ? ((x + y) % 4 < 2 ? '#facc15' : '#0f172a') : Math.hypot(x - 7.5, y - 7.5) < 3.5 ? '#0f172a' : '#facc15');
      }
  });

  // Default custom block tiles
  const customDefaults = ['#38bdf8', '#f472b6', '#a3e635', '#fb923c', '#c084fc', '#facc15', '#2dd4bf', '#f87171'];
  for (let i = 0; i < 8; i++) {
    drawNoise(ctx, (TileIndex.Custom1 + i) as TileIndex, [customDefaults[i], '#ffffff'], '#1e293b');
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
  pCanvas.width = 16;
  pCanvas.height = 16;
  const pCtx = pCanvas.getContext('2d')!;

  const refreshPreview = (bId: BlockId, tIdx: TileIndex) => {
    const col = tIdx % ATLAS_COLS;
    const row = Math.floor(tIdx / ATLAS_COLS);
    pCtx.clearRect(0, 0, 16, 16);
    pCtx.drawImage(canvas, col * 16, row * 16, 16, 16, 0, 0, 16, 16);
    tilePreviews.set(bId, pCanvas.toDataURL());
  };

  for (let b = 1; b <= BlockId.Custom8; b++) {
    refreshPreview(b as BlockId, getTileForFace(b as BlockId, 'side'));
  }

  const updateCustomBlockTile = (def: CustomBlockDef) => {
    const tIdx = (TileIndex.Custom1 + def.slot) as TileIndex;
    const ox = (tIdx % ATLAS_COLS) * 16;
    const oy = Math.floor(tIdx / ATLAS_COLS) * 16;
    for (let i = 0; i < 256; i++) {
      ctx.fillStyle = def.pixels[i] || '#ffffff';
      ctx.fillRect(ox + (i % 16), oy + Math.floor(i / 16), 1, 1);
    }
    texture.needsUpdate = true;
    refreshPreview(def.blockId, tIdx);
  };

  return { opaqueMaterial, transparentMaterial, emissiveMaterial, tilePreviews, updateCustomBlockTile };
}

export function getTileForFace(block: BlockId, faceDir: 'top' | 'bottom' | 'side'): TileIndex {
  switch (block) {
    case BlockId.Grass:
      return faceDir === 'top' ? TileIndex.GrassTop : faceDir === 'bottom' ? TileIndex.Dirt : TileIndex.GrassSide;
    case BlockId.Dirt: return TileIndex.Dirt;
    case BlockId.Stone: return TileIndex.Stone;
    case BlockId.Cobble: return TileIndex.Cobble;
    case BlockId.Wood: return faceDir === 'side' ? TileIndex.WoodSide : TileIndex.WoodTop;
    case BlockId.Planks: return TileIndex.Planks;
    case BlockId.Leaves: return TileIndex.Leaves;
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
    case BlockId.VaultWall: return TileIndex.VaultWall;
    case BlockId.VaultRusted: return TileIndex.VaultRusted;
    case BlockId.FlowerRed: return TileIndex.FlowerRed;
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
    case BlockId.Lava: return TileIndex.Lava;
    case BlockId.Oil: return TileIndex.Oil;
    case BlockId.Gasoline: return TileIndex.Gasoline;
    case BlockId.AppleJuice: return TileIndex.AppleJuice;
    case BlockId.TNT: return faceDir === 'side' ? TileIndex.TNTSide : TileIndex.TNTTop;
    case BlockId.NukeBomb: return TileIndex.NukeBomb;
    case BlockId.Custom1:
    case BlockId.Custom2:
    case BlockId.Custom3:
    case BlockId.Custom4:
    case BlockId.Custom5:
    case BlockId.Custom6:
    case BlockId.Custom7:
    case BlockId.Custom8:
      return (TileIndex.Custom1 + (block - BlockId.Custom1)) as TileIndex;
    default:
      return TileIndex.Stone;
  }
}
