import * as THREE from 'three';
import { BlockId, CustomBlockDef } from '../types';

/**
 * 100% procedural 16x16 voxel texture atlas (8x8 = 64 tiles, 128x128 px).
 * Includes 8 dynamic tile slots (Custom1..Custom8) for the kid-friendly Block Designer!
 */
export const ATLAS_COLS = 8;
export const ATLAS_ROWS = 8;
const TILE_SIZE = 16;

export enum TileIndex {
  GrassTop = 0,
  GrassSide = 1,
  Dirt = 2,
  WoodSide = 3,
  WoodTop = 4,
  Planks = 5,
  Stone = 6,
  Cobble = 7,
  Brick = 8,
  Sand = 9,
  Water = 10,
  Leaves = 11,
  Glass = 12,
  DoorClosed = 13,
  DoorOpen = 14,
  Fence = 15,
  Stairs = 16,
  GoldBlock = 17,
  IronBlock = 18,
  DiamondBlock = 19,
  EmeraldBlock = 20,
  RedBlock = 21,
  BlueBlock = 22,
  YellowBlock = 23,
  GreenBlock = 24,
  PurpleBlock = 25,
  WhiteBlock = 26,
  Lantern = 27,
  Asphalt = 28,
  TNTSide = 29,
  TNTTop = 30,
  SmallNuke = 31,
  MegaNuke = 32,
  Custom1 = 40,
  Custom2 = 41,
  Custom3 = 42,
  Custom4 = 43,
  Custom5 = 44,
  Custom6 = 45,
  Custom7 = 46,
  Custom8 = 47,
}

function seededRandom(seed: number) {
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
  painter: (p: (x: number, y: number, color: string) => void, rand: () => number) => void
) {
  const col = tileIdx % ATLAS_COLS;
  const row = Math.floor(tileIdx / ATLAS_COLS);
  const ox = col * TILE_SIZE;
  const oy = row * TILE_SIZE;
  const rand = seededRandom((tileIdx + 1) * 7919);

  const px = (x: number, y: number, color: string) => {
    if (x < 0 || x >= TILE_SIZE || y < 0 || y >= TILE_SIZE) return;
    ctx.fillStyle = color;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  };

  painter(px, rand);
}

function drawSolidNoise(
  ctx: CanvasRenderingContext2D,
  tileIdx: TileIndex,
  tones: string[],
  borderColor?: string
) {
  drawTile(ctx, tileIdx, (px, rand) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (borderColor && (x === 0 || y === 0 || x === 15 || y === 15)) {
          px(x, y, borderColor);
        } else {
          px(x, y, tones[Math.floor(rand() * tones.length)]);
        }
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

  drawSolidNoise(ctx, TileIndex.GrassTop, ['#4ade80', '#22c55e', '#16a34a', '#34d399']);
  drawSolidNoise(ctx, TileIndex.Dirt, ['#78350f', '#92400e', '#713f12', '#6b3410']);

  // Grass Side
  drawTile(ctx, TileIndex.GrassSide, (px, rand) => {
    const dirt = ['#78350f', '#92400e', '#713f12'];
    const grass = ['#22c55e', '#16a34a', '#4ade80'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const isGrass = y < 4 || (y === 4 && rand() > 0.45) || (y === 5 && rand() > 0.78);
        px(x, y, isGrass ? grass[Math.floor(rand() * grass.length)] : dirt[Math.floor(rand() * dirt.length)]);
      }
    }
  });

  // Wood Side
  drawTile(ctx, TileIndex.WoodSide, (px, rand) => {
    const tones = ['#5c2e0e', '#78350f', '#451a03', '#6b3410'];
    for (let x = 0; x < 16; x++) {
      const colTone = tones[x % tones.length];
      for (let y = 0; y < 16; y++) {
        px(x, y, rand() > 0.75 ? tones[Math.floor(rand() * tones.length)] : colTone);
      }
    }
  });

  // Wood Top
  drawTile(ctx, TileIndex.WoodTop, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
        if (d > 6.5) px(x, y, '#451a03');
        else if (Math.floor(d) % 2 === 0) px(x, y, '#d97706');
        else px(x, y, '#b45309');
      }
    }
  });

  // Planks
  drawTile(ctx, TileIndex.Planks, (px, rand) => {
    const tones = ['#d97706', '#b45309', '#c26a08', '#e59326'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (y % 4 === 0) px(x, y, '#78350f');
        else if ((x === 7 && Math.floor(y / 4) % 2 === 0) || (x === 15 && Math.floor(y / 4) % 2 === 1)) {
          px(x, y, '#78350f');
        } else {
          px(x, y, tones[Math.floor(rand() * tones.length)]);
        }
      }
    }
  });

  drawSolidNoise(ctx, TileIndex.Stone, ['#94a3b8', '#64748b', '#7b8aa0', '#cbd5e1']);

  // Cobble
  drawTile(ctx, TileIndex.Cobble, (px, rand) => {
    const tones = ['#64748b', '#475569', '#94a3b8'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const mortar = y % 5 === 0 || (Math.floor(y / 5) % 2 === 0 ? x % 6 === 0 : (x + 3) % 6 === 0);
        px(x, y, mortar ? '#334155' : tones[Math.floor(rand() * tones.length)]);
      }
    }
  });

  // Brick
  drawTile(ctx, TileIndex.Brick, (px, rand) => {
    const tones = ['#b91c1c', '#991b1b', '#dc2626'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const mortar = y % 4 === 0 || (Math.floor(y / 4) % 2 === 0 ? x % 8 === 0 : (x + 4) % 8 === 0);
        px(x, y, mortar ? '#e2e8f0' : tones[Math.floor(rand() * tones.length)]);
      }
    }
  });

  drawSolidNoise(ctx, TileIndex.Sand, ['#fde047', '#facc15', '#fef08a', '#eab308']);

  // Water
  drawTile(ctx, TileIndex.Water, (px, rand) => {
    const tones = ['rgba(14,165,233,0.74)', 'rgba(56,189,248,0.74)', 'rgba(2,132,199,0.74)'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        px(
          x,
          y,
          (y === 3 || y === 11) && x % 4 < 2 ? 'rgba(224,242,254,0.85)' : tones[Math.floor(rand() * tones.length)]
        );
      }
    }
  });

  drawSolidNoise(ctx, TileIndex.Leaves, ['#15803d', '#166534', '#22c55e', '#14532d']);

  // Glass with crisp pixel frame
  drawTile(ctx, TileIndex.Glass, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (x === 0 || y === 0 || x === 15 || y === 15) px(x, y, 'rgba(224,242,254,0.96)');
        else if (x === 1 || y === 1 || x === 14 || y === 14) px(x, y, 'rgba(125,211,252,0.8)');
        else if ((x === 4 && y === 3) || (x === 3 && y === 4) || (x === 11 && y === 12)) {
          px(x, y, 'rgba(255,255,255,0.9)');
        } else {
          px(x, y, 'rgba(186,230,253,0.22)');
        }
      }
    }
  });

  // Door Closed
  drawTile(ctx, TileIndex.DoorClosed, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (x === 0 || x === 15 || y === 0 || y === 15) px(x, y, '#451a03');
        else if (x >= 4 && x <= 11 && y >= 2 && y <= 6) px(x, y, '#bae6fd'); // window
        else if (x === 12 && (y === 9 || y === 10)) px(x, y, '#facc15'); // handle
        else px(x, y, x % 4 === 0 ? '#78350f' : '#92400e');
      }
    }
  });

  // Door Open (semi-transparent frame)
  drawTile(ctx, TileIndex.DoorOpen, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (x < 3 || y === 0 || y === 15) px(x, y, '#78350f');
        else px(x, y, 'rgba(0,0,0,0)');
      }
    }
  });

  // Fence
  drawTile(ctx, TileIndex.Fence, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const post = x >= 6 && x <= 9;
        const rail = y === 4 || y === 5 || y === 10 || y === 11;
        if (post || rail) px(x, y, post ? '#92400e' : '#b45309');
      }
    }
  });

  // Stairs
  drawTile(ctx, TileIndex.Stairs, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const band = Math.floor(y / 4);
        px(x, y, y % 4 === 0 ? '#475569' : band % 2 === 0 ? '#94a3b8' : '#cbd5e1');
      }
    }
  });

  // Precious Metal & Gem Blocks
  drawSolidNoise(ctx, TileIndex.GoldBlock, ['#facc15', '#eab308', '#fde047'], '#ca8a04');
  drawSolidNoise(ctx, TileIndex.IronBlock, ['#e2e8f0', '#cbd5e1', '#f8fafc'], '#94a3b8');
  drawSolidNoise(ctx, TileIndex.DiamondBlock, ['#22d3ee', '#06b6d4', '#67e8f9'], '#0891b2');
  drawSolidNoise(ctx, TileIndex.EmeraldBlock, ['#10b981', '#059669', '#34d399'], '#047857');

  // Color Blocks
  drawSolidNoise(ctx, TileIndex.RedBlock, ['#ef4444', '#dc2626', '#f87171'], '#b91c1c');
  drawSolidNoise(ctx, TileIndex.BlueBlock, ['#3b82f6', '#2563eb', '#60a5fa'], '#1d4ed8');
  drawSolidNoise(ctx, TileIndex.YellowBlock, ['#eab308', '#facc15', '#fde047'], '#ca8a04');
  drawSolidNoise(ctx, TileIndex.GreenBlock, ['#22c55e', '#16a34a', '#4ade80'], '#15803d');
  drawSolidNoise(ctx, TileIndex.PurpleBlock, ['#a855f7', '#9333ea', '#c084fc'], '#7e22ce');
  drawSolidNoise(ctx, TileIndex.WhiteBlock, ['#f8fafc', '#f1f5f9', '#e2e8f0'], '#cbd5e1');

  // Glowing Lantern
  drawTile(ctx, TileIndex.Lantern, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (x < 2 || y < 2 || x > 13 || y > 13) px(x, y, '#451a03');
        else if (x === 2 || y === 2 || x === 13 || y === 13) px(x, y, '#f59e0b');
        else if (x >= 5 && x <= 10 && y >= 5 && y <= 10) px(x, y, '#ffffff');
        else px(x, y, '#fef08a');
      }
    }
  });

  // Asphalt
  drawTile(ctx, TileIndex.Asphalt, (px, rand) => {
    const tones = ['#1e293b', '#0f172a', '#334155'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if ((y === 7 || y === 8) && x >= 4 && x <= 11) px(x, y, '#facc15');
        else px(x, y, tones[Math.floor(rand() * tones.length)]);
      }
    }
  });

  // TNT
  drawTile(ctx, TileIndex.TNTSide, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (y >= 5 && y <= 10) px(x, y, '#f8fafc');
        else px(x, y, x % 3 === 0 ? '#b91c1c' : '#ef4444');
      }
    }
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

  // Small Nuke
  drawTile(ctx, TileIndex.SmallNuke, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const border = x < 2 || y < 2 || x > 13 || y > 13;
        if (border) px(x, y, (x + y) % 4 < 2 ? '#facc15' : '#0f172a');
        else px(x, y, Math.hypot(x - 7.5, y - 7.5) < 3.5 ? '#0f172a' : '#facc15');
      }
    }
  });

  // Mega Nuke
  drawTile(ctx, TileIndex.MegaNuke, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const border = x < 2 || y < 2 || x > 13 || y > 13;
        if (border) px(x, y, (x + y) % 4 < 2 ? '#f97316' : '#0f172a');
        else px(x, y, Math.hypot(x - 7.5, y - 7.5) < 4 ? '#ef4444' : '#facc15');
      }
    }
  });

  // Initialize default placeholder patterns for Custom1..Custom8
  const defaultCustomColors = ['#38bdf8', '#f472b6', '#a3e635', '#fb923c', '#c084fc', '#facc15', '#2dd4bf', '#f87171'];
  for (let i = 0; i < 8; i++) {
    drawSolidNoise(ctx, (TileIndex.Custom1 + i) as TileIndex, [defaultCustomColors[i], '#ffffff'], '#1e293b');
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  // MeshBasicMaterial with baked Minecraft-style vertex colors + AO = 0 GPU lighting cost (60 FPS on Android!)
  const opaqueMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    vertexColors: true,
  });

  const transparentMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    vertexColors: true,
    side: THREE.DoubleSide,
  });

  // Always full brightness even at night (for Lanterns!)
  const emissiveMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    vertexColors: true,
  });

  const tilePreviews = new Map<BlockId, string>();
  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = 16;
  previewCanvas.height = 16;
  const pCtx = previewCanvas.getContext('2d')!;

  const refreshPreview = (bId: BlockId, tIdx: TileIndex) => {
    const col = tIdx % ATLAS_COLS;
    const row = Math.floor(tIdx / ATLAS_COLS);
    pCtx.clearRect(0, 0, 16, 16);
    pCtx.drawImage(canvas, col * 16, row * 16, 16, 16, 0, 0, 16, 16);
    tilePreviews.set(bId, previewCanvas.toDataURL());
  };

  for (let b = 1; b <= BlockId.Custom8; b++) {
    refreshPreview(b as BlockId, getTileForFace(b as BlockId, 'side'));
  }

  const updateCustomBlockTile = (def: CustomBlockDef) => {
    const tIdx = (TileIndex.Custom1 + def.slot) as TileIndex;
    const col = tIdx % ATLAS_COLS;
    const row = Math.floor(tIdx / ATLAS_COLS);
    const ox = col * TILE_SIZE;
    const oy = row * TILE_SIZE;

    for (let i = 0; i < 256; i++) {
      const px = i % 16;
      const py = Math.floor(i / 16);
      ctx.fillStyle = def.pixels[i] || '#ffffff';
      ctx.fillRect(ox + px, oy + py, 1, 1);
    }
    texture.needsUpdate = true;
    refreshPreview(def.blockId, tIdx);
  };

  return {
    opaqueMaterial,
    transparentMaterial,
    emissiveMaterial,
    tilePreviews,
    updateCustomBlockTile,
  };
}

export function getTileForFace(block: BlockId, faceDir: 'top' | 'bottom' | 'side'): TileIndex {
  switch (block) {
    case BlockId.Grass:
      if (faceDir === 'top') return TileIndex.GrassTop;
      if (faceDir === 'bottom') return TileIndex.Dirt;
      return TileIndex.GrassSide;
    case BlockId.Dirt:
      return TileIndex.Dirt;
    case BlockId.Wood:
      return faceDir === 'side' ? TileIndex.WoodSide : TileIndex.WoodTop;
    case BlockId.Planks:
      return TileIndex.Planks;
    case BlockId.Stone:
      return TileIndex.Stone;
    case BlockId.Cobble:
      return TileIndex.Cobble;
    case BlockId.Brick:
      return TileIndex.Brick;
    case BlockId.Sand:
      return TileIndex.Sand;
    case BlockId.Water:
      return TileIndex.Water;
    case BlockId.Leaves:
      return TileIndex.Leaves;
    case BlockId.Glass:
      return TileIndex.Glass;
    case BlockId.DoorClosed:
      return TileIndex.DoorClosed;
    case BlockId.DoorOpen:
      return TileIndex.DoorOpen;
    case BlockId.Fence:
      return TileIndex.Fence;
    case BlockId.Stairs:
      return TileIndex.Stairs;
    case BlockId.GoldBlock:
      return TileIndex.GoldBlock;
    case BlockId.IronBlock:
      return TileIndex.IronBlock;
    case BlockId.DiamondBlock:
      return TileIndex.DiamondBlock;
    case BlockId.EmeraldBlock:
      return TileIndex.EmeraldBlock;
    case BlockId.RedBlock:
      return TileIndex.RedBlock;
    case BlockId.BlueBlock:
      return TileIndex.BlueBlock;
    case BlockId.YellowBlock:
      return TileIndex.YellowBlock;
    case BlockId.GreenBlock:
      return TileIndex.GreenBlock;
    case BlockId.PurpleBlock:
      return TileIndex.PurpleBlock;
    case BlockId.WhiteBlock:
      return TileIndex.WhiteBlock;
    case BlockId.Lantern:
      return TileIndex.Lantern;
    case BlockId.Asphalt:
      return TileIndex.Asphalt;
    case BlockId.TNT:
      return faceDir === 'side' ? TileIndex.TNTSide : TileIndex.TNTTop;
    case BlockId.SmallNuke:
      return TileIndex.SmallNuke;
    case BlockId.MegaNuke:
      return TileIndex.MegaNuke;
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
