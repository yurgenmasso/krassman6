import * as THREE from 'three';
import { BlockId } from '../types';

/**
 * Generates a 100% procedural 16x16-per-tile voxel texture atlas on HTML5 Canvas.
 * Grid: 8 columns x 4 rows = 32 tile slots (128x64 px total, crisp NearestFilter).
 */
export const ATLAS_COLS = 8;
export const ATLAS_ROWS = 4;
const TILE_SIZE = 16;

// Tile indices in the atlas
export enum TileIndex {
  GrassTop = 0,
  GrassSide = 1,
  Dirt = 2,
  Stone = 3,
  WoodSide = 4,
  WoodTop = 5,
  Planks = 6,
  Sand = 7,
  Water = 8,
  Leaves = 9,
  Bronze = 10,
  CastleStone = 11,
  Brick = 12,
  Steel = 13,
  Asphalt = 14,
  Glass = 15,
  Bunker = 16,
  TNTSide = 17,
  TNTTop = 18,
  NukeBlock = 19,
  NeonTitanium = 20,
  BioGlow = 21,
  BlueCore = 22,
  RedCore = 23,
  GoldOre = 24,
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

export function createVoxelAtlas(): {
  opaqueMaterial: THREE.MeshLambertMaterial;
  transparentMaterial: THREE.MeshLambertMaterial;
  tilePreviews: Map<BlockId, string>;
} {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * TILE_SIZE;
  canvas.height = ATLAS_ROWS * TILE_SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Grass Top
  drawTile(ctx, TileIndex.GrassTop, (px, rand) => {
    const tones = ['#4ade80', '#22c55e', '#16a34a', '#34d399'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, tones[Math.floor(rand() * tones.length)]);
  });

  // Dirt
  drawTile(ctx, TileIndex.Dirt, (px, rand) => {
    const tones = ['#78350f', '#92400e', '#713f12', '#6b3410'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, tones[Math.floor(rand() * tones.length)]);
  });

  // Grass Side
  drawTile(ctx, TileIndex.GrassSide, (px, rand) => {
    const dirt = ['#78350f', '#92400e', '#713f12'];
    const grass = ['#22c55e', '#16a34a', '#4ade80'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const isGrass = y < 4 || (y === 4 && rand() > 0.45) || (y === 5 && rand() > 0.75);
        px(x, y, isGrass ? grass[Math.floor(rand() * grass.length)] : dirt[Math.floor(rand() * dirt.length)]);
      }
    }
  });

  // Stone
  drawTile(ctx, TileIndex.Stone, (px, rand) => {
    const tones = ['#94a3b8', '#64748b', '#7b8aa0', '#cbd5e1'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, tones[Math.floor(rand() * tones.length)]);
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
        const dx = Math.abs(x - 7.5);
        const dy = Math.abs(y - 7.5);
        const d = Math.max(dx, dy);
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

  // Sand
  drawTile(ctx, TileIndex.Sand, (px, rand) => {
    const tones = ['#fde047', '#facc15', '#fef08a', '#eab308'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, tones[Math.floor(rand() * tones.length)]);
  });

  // Water
  drawTile(ctx, TileIndex.Water, (px, rand) => {
    const tones = ['rgba(14,165,233,0.78)', 'rgba(56,189,248,0.78)', 'rgba(2,132,199,0.78)'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, (y === 3 || y === 11) && x % 4 < 2 ? 'rgba(224,242,254,0.85)' : tones[Math.floor(rand() * tones.length)]);
  });

  // Leaves
  drawTile(ctx, TileIndex.Leaves, (px, rand) => {
    const tones = ['#15803d', '#166534', '#22c55e', '#14532d'];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, tones[Math.floor(rand() * tones.length)]);
  });

  // Bronze Wall
  drawTile(ctx, TileIndex.Bronze, (px, rand) => {
    const tones = ['#b45309', '#cd7f32', '#d97706', '#92400e'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (x === 0 || y === 0 || x === 15 || y === 15) px(x, y, '#78350f');
        else if ((x === 3 || x === 12) && (y === 3 || y === 12)) px(x, y, '#fde68a');
        else px(x, y, tones[Math.floor(rand() * tones.length)]);
      }
    }
  });

  // Castle Stone
  drawTile(ctx, TileIndex.CastleStone, (px, rand) => {
    const tones = ['#64748b', '#475569', '#94a3b8'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const mortar = y % 8 === 0 || (Math.floor(y / 8) % 2 === 0 ? x % 8 === 0 : (x + 4) % 8 === 0);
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

  // Steel
  drawTile(ctx, TileIndex.Steel, (px, rand) => {
    const tones = ['#64748b', '#475569', '#94a3b8'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (x === 0 || y === 0 || x === 15 || y === 15) px(x, y, '#1e293b');
        else if ((x === 2 || x === 13) && (y === 2 || y === 13)) px(x, y, '#e2e8f0');
        else px(x, y, tones[Math.floor(rand() * tones.length)]);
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

  // Glass
  drawTile(ctx, TileIndex.Glass, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (x === 0 || y === 0 || x === 15 || y === 15) px(x, y, 'rgba(186,230,253,0.92)');
        else if ((x === 3 && y === 3) || (x === 4 && y === 2) || (x === 12 && y === 12)) {
          px(x, y, 'rgba(255,255,255,0.85)');
        } else {
          px(x, y, 'rgba(125,211,252,0.32)');
        }
      }
    }
  });

  // Bunker Concrete
  drawTile(ctx, TileIndex.Bunker, (px, rand) => {
    const tones = ['#52525b', '#3f3f46', '#71717a'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (y === 0 || y === 15) px(x, y, '#27272a');
        else if (y === 2 && x % 4 < 2) px(x, y, '#eab308');
        else px(x, y, tones[Math.floor(rand() * tones.length)]);
      }
    }
  });

  // TNT Side
  drawTile(ctx, TileIndex.TNTSide, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (y >= 5 && y <= 10) {
          px(x, y, '#f8fafc');
        } else {
          px(x, y, x % 3 === 0 ? '#b91c1c' : '#ef4444');
        }
      }
    }
    // Simple pixel "TNT" marks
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

  // TNT Top
  drawTile(ctx, TileIndex.TNTTop, (px) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        px(x, y, x === 0 || y === 0 || x === 15 || y === 15 ? '#991b1b' : '#ef4444');
    px(7, 7, '#1e293b');
    px(8, 7, '#facc15');
  });

  // Nuke Block
  drawTile(ctx, TileIndex.NukeBlock, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const border = x < 2 || y < 2 || x > 13 || y > 13;
        if (border) {
          px(x, y, (x + y) % 4 < 2 ? '#facc15' : '#0f172a');
        } else {
          const dx = x - 7.5;
          const dy = y - 7.5;
          const dist = Math.hypot(dx, dy);
          px(x, y, dist < 2.2 ? '#0f172a' : dist < 5.2 && ((x > 7 && y < 8) || (x < 8 && y < 8) || y > 9) ? '#0f172a' : '#facc15');
        }
      }
    }
  });

  // Neon Titanium
  drawTile(ctx, TileIndex.NeonTitanium, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (x === 1 || y === 1 || x === 14 || y === 14) px(x, y, '#22d3ee');
        else if (x === 0 || y === 0 || x === 15 || y === 15) px(x, y, '#0f172a');
        else if (x === 7 || y === 7) px(x, y, '#0891b2');
        else px(x, y, '#1e293b');
      }
    }
  });

  // Bio-Glow
  drawTile(ctx, TileIndex.BioGlow, (px, rand) => {
    const tones = ['#065f46', '#047857', '#10b981'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const vein = (x + y) % 7 === 0 || (x - y + 16) % 9 === 0;
        px(x, y, vein ? '#a3e635' : tones[Math.floor(rand() * tones.length)]);
      }
    }
  });

  // Blue Core
  drawTile(ctx, TileIndex.BlueCore, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x - 7.5, y - 7.5);
        if (d < 3.5) px(x, y, '#93c5fd');
        else if (d < 6) px(x, y, '#2563eb');
        else px(x, y, '#1e3a8a');
      }
    }
  });

  // Red Core
  drawTile(ctx, TileIndex.RedCore, (px) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x - 7.5, y - 7.5);
        if (d < 3.5) px(x, y, '#fca5a5');
        else if (d < 6) px(x, y, '#dc2626');
        else px(x, y, '#7f1d1d');
      }
    }
  });

  // Gold / Metal Ore
  drawTile(ctx, TileIndex.GoldOre, (px, rand) => {
    const stone = ['#64748b', '#94a3b8', '#475569'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const ore = rand() > 0.84;
        px(x, y, ore ? '#f59e0b' : stone[Math.floor(rand() * stone.length)]);
      }
    }
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const opaqueMaterial = new THREE.MeshLambertMaterial({
    map: texture,
    vertexColors: true,
  });

  const transparentMaterial = new THREE.MeshLambertMaterial({
    map: texture,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    vertexColors: true,
    side: THREE.DoubleSide,
  });

  // Create small data-URL preview icons for UI hotbar
  const tilePreviews = new Map<BlockId, string>();
  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = 16;
  previewCanvas.height = 16;
  const pCtx = previewCanvas.getContext('2d')!;

  const blockToPreviewTile: Array<[BlockId, TileIndex]> = [
    [BlockId.Grass, TileIndex.GrassSide],
    [BlockId.Dirt, TileIndex.Dirt],
    [BlockId.Stone, TileIndex.Stone],
    [BlockId.Wood, TileIndex.WoodSide],
    [BlockId.Planks, TileIndex.Planks],
    [BlockId.Sand, TileIndex.Sand],
    [BlockId.Water, TileIndex.Water],
    [BlockId.Leaves, TileIndex.Leaves],
    [BlockId.Bronze, TileIndex.Bronze],
    [BlockId.CastleStone, TileIndex.CastleStone],
    [BlockId.Brick, TileIndex.Brick],
    [BlockId.Steel, TileIndex.Steel],
    [BlockId.Asphalt, TileIndex.Asphalt],
    [BlockId.Glass, TileIndex.Glass],
    [BlockId.Bunker, TileIndex.Bunker],
    [BlockId.TNT, TileIndex.TNTSide],
    [BlockId.NukeBlock, TileIndex.NukeBlock],
    [BlockId.NeonTitanium, TileIndex.NeonTitanium],
    [BlockId.BioGlow, TileIndex.BioGlow],
    [BlockId.BlueCore, TileIndex.BlueCore],
    [BlockId.RedCore, TileIndex.RedCore],
    [BlockId.GoldOre, TileIndex.GoldOre],
  ];

  for (const [bId, tIdx] of blockToPreviewTile) {
    const col = tIdx % ATLAS_COLS;
    const row = Math.floor(tIdx / ATLAS_COLS);
    pCtx.clearRect(0, 0, 16, 16);
    pCtx.drawImage(canvas, col * 16, row * 16, 16, 16, 0, 0, 16, 16);
    tilePreviews.set(bId, previewCanvas.toDataURL());
  }

  return { opaqueMaterial, transparentMaterial, tilePreviews };
}

export function getTileForFace(block: BlockId, faceDir: 'top' | 'bottom' | 'side'): TileIndex {
  switch (block) {
    case BlockId.Grass:
      if (faceDir === 'top') return TileIndex.GrassTop;
      if (faceDir === 'bottom') return TileIndex.Dirt;
      return TileIndex.GrassSide;
    case BlockId.Dirt:
      return TileIndex.Dirt;
    case BlockId.Stone:
      return TileIndex.Stone;
    case BlockId.Wood:
      return faceDir === 'side' ? TileIndex.WoodSide : TileIndex.WoodTop;
    case BlockId.Planks:
      return TileIndex.Planks;
    case BlockId.Sand:
      return TileIndex.Sand;
    case BlockId.Water:
      return TileIndex.Water;
    case BlockId.Leaves:
      return TileIndex.Leaves;
    case BlockId.Bronze:
      return TileIndex.Bronze;
    case BlockId.CastleStone:
      return TileIndex.CastleStone;
    case BlockId.Brick:
      return TileIndex.Brick;
    case BlockId.Steel:
      return TileIndex.Steel;
    case BlockId.Asphalt:
      return TileIndex.Asphalt;
    case BlockId.Glass:
      return TileIndex.Glass;
    case BlockId.Bunker:
      return TileIndex.Bunker;
    case BlockId.TNT:
      return faceDir === 'side' ? TileIndex.TNTSide : TileIndex.TNTTop;
    case BlockId.NukeBlock:
      return TileIndex.NukeBlock;
    case BlockId.NeonTitanium:
      return TileIndex.NeonTitanium;
    case BlockId.BioGlow:
      return TileIndex.BioGlow;
    case BlockId.BlueCore:
      return TileIndex.BlueCore;
    case BlockId.RedCore:
      return TileIndex.RedCore;
    case BlockId.GoldOre:
      return TileIndex.GoldOre;
    default:
      return TileIndex.Stone;
  }
}
