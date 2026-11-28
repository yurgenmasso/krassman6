import * as THREE from 'three';
import { AnimalId, BlockId, FurnitureId, NpcId } from '../types';
import { BLOCK_CATALOG } from '../data/catalog';
import { ATLAS_COLS, ATLAS_ROWS, getTileForFace } from '../engine/textures';
import { fbm2D, hash2D, hash3D } from './noise';
import { stampStructure } from './structures';

export const CHUNK_SIZE = 16;
export const WORLD_Y = 40;
export const WATER_LEVEL = 12;

export type BiomeType = 'pradera' | 'bosque' | 'desierto' | 'tundra' | 'oceano' | 'isla';

interface ChunkData {
  cx: number;
  cz: number;
  blocks: Uint8Array;
  opaque: THREE.Mesh | null;
  transparent: THREE.Mesh | null;
  emissive: THREE.Mesh | null;
  dirty: boolean;
}

export interface WorldSpawnHook {
  onNaturalFurniture: (type: FurnitureId, x: number, y: number, z: number, rotY: number) => void;
  onNaturalVaultDoor: (vaultNumber: number, x: number, y: number, z: number, rotY: number) => void;
  onNaturalNpc: (type: NpcId, x: number, y: number, z: number) => void;
  onNaturalAnimal: (type: AnimalId, x: number, y: number, z: number) => void;
}

const FACES: Array<{
  dir: [number, number, number];
  faceType: 'top' | 'bottom' | 'side';
  shade: number;
  corners: Array<[number, number, number, number, number]>;
}> = [
  {
    dir: [0, 1, 0],
    faceType: 'top',
    shade: 1.0,
    corners: [[0, 1, 1, 0, 1], [1, 1, 1, 1, 1], [1, 1, 0, 1, 0], [0, 1, 0, 0, 0]],
  },
  {
    dir: [0, -1, 0],
    faceType: 'bottom',
    shade: 0.58,
    corners: [[0, 0, 0, 0, 1], [1, 0, 0, 1, 1], [1, 0, 1, 1, 0], [0, 0, 1, 0, 0]],
  },
  {
    dir: [1, 0, 0],
    faceType: 'side',
    shade: 0.74,
    corners: [[1, 0, 1, 0, 0], [1, 0, 0, 1, 0], [1, 1, 0, 1, 1], [1, 1, 1, 0, 1]],
  },
  {
    dir: [-1, 0, 0],
    faceType: 'side',
    shade: 0.74,
    corners: [[0, 0, 0, 0, 0], [0, 0, 1, 1, 0], [0, 1, 1, 1, 1], [0, 1, 0, 0, 1]],
  },
  {
    dir: [0, 0, 1],
    faceType: 'side',
    shade: 0.86,
    corners: [[0, 0, 1, 0, 0], [1, 0, 1, 1, 0], [1, 1, 1, 1, 1], [0, 1, 1, 0, 1]],
  },
  {
    dir: [0, 0, -1],
    faceType: 'side',
    shade: 0.86,
    corners: [[1, 0, 0, 0, 0], [0, 0, 0, 1, 0], [0, 1, 0, 1, 1], [1, 1, 0, 0, 1]],
  },
];

export interface VoxelHit {
  blockPos: THREE.Vector3;
  placePos: THREE.Vector3;
  blockId: BlockId;
}

export class InfiniteVoxelWorld {
  public readonly group = new THREE.Group();
  public seed = 2002026;
  private chunks = new Map<string, ChunkData>();
  private spawnedStructureChunks = new Set<string>();
  public readonly modifiedBlocks = new Map<string, BlockId>();
  public readonly plantedCrops = new Map<string, { x: number; y: number; z: number; timer: number }>();

  constructor(
    private opaqueMaterial: THREE.MeshBasicMaterial,
    private transparentMaterial: THREE.MeshBasicMaterial,
    private emissiveMaterial: THREE.MeshBasicMaterial,
    private spawnHook?: WorldSpawnHook
  ) {}

  private chunkKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  private localIdx(lx: number, y: number, lz: number): number {
    return (y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
  }

  public getLoadedChunkCount(): number {
    return this.chunks.size;
  }

  public reset(newSeed?: number) {
    for (const c of this.chunks.values()) this.disposeChunkMeshes(c);
    this.chunks.clear();
    this.spawnedStructureChunks.clear();
    this.modifiedBlocks.clear();
    this.plantedCrops.clear();
    if (newSeed !== undefined) this.seed = newSeed;
  }

  public applySavedModifications(mods: Array<[number, number, number, BlockId]>) {
    for (const [x, y, z, b] of mods) {
      this.modifiedBlocks.set(`${x},${y},${z}`, b);
      const cx = Math.floor(x / CHUNK_SIZE);
      const cz = Math.floor(z / CHUNK_SIZE);
      const ch = this.chunks.get(this.chunkKey(cx, cz));
      if (ch && y >= 0 && y < WORLD_Y) {
        const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        ch.blocks[this.localIdx(lx, y, lz)] = b;
        ch.dirty = true;
      }
      if (BLOCK_CATALOG[b]?.isCrop) {
        this.plantedCrops.set(`${x},${y},${z}`, { x, y, z, timer: 12 });
      }
    }
    this.flushDirtyChunks();
  }

  public exportModifications(): Array<[number, number, number, BlockId]> {
    const out: Array<[number, number, number, BlockId]> = [];
    for (const [key, b] of this.modifiedBlocks.entries()) {
      const [x, y, z] = key.split(',').map(Number);
      out.push([x, y, z, b]);
    }
    return out;
  }

  public sampleColumn(wx: number, wz: number): { biome: BiomeType; height: number } {
    const distOrigin = Math.hypot(wx, wz);
    const continent = fbm2D(wx * 0.013, wz * 0.013, this.seed, 3);
    const temp = fbm2D(wx * 0.0085 + 110, wz * 0.0085 - 60, this.seed + 31, 2);
    const moisture = fbm2D(wx * 0.011 - 80, wz * 0.011 + 120, this.seed + 73, 2);
    const detail = fbm2D(wx * 0.052, wz * 0.052, this.seed + 19, 2);

    if (distOrigin < 44 && wx > 30) {
      const t = Math.min(1, (wx - 30) / 8);
      return { biome: 'oceano', height: Math.round(14 - t * 6) };
    }
    if (distOrigin < 24) {
      return { biome: 'pradera', height: 14 };
    }

    if (continent < 0.38) {
      if (continent > 0.33 && detail > 0.6) {
        return { biome: 'isla', height: Math.round(13 + detail * 2.5) };
      }
      return { biome: 'oceano', height: Math.round(6 + continent * 10) };
    }

    let biome: BiomeType = 'pradera';
    if (temp < 0.34) biome = 'tundra';
    else if (temp > 0.66 && moisture < 0.5) biome = 'desierto';
    else if (moisture > 0.56) biome = 'bosque';

    const baseH = 13 + (continent - 0.38) * 14 + (detail - 0.5) * 4;
    return { biome, height: Math.max(WATER_LEVEL + 1, Math.min(WORLD_Y - 12, Math.round(baseH))) };
  }

  public getBiomeAt(wx: number, wz: number): BiomeType {
    return this.sampleColumn(Math.floor(wx), Math.floor(wz)).biome;
  }

  public getBlock(x: number, y: number, z: number): BlockId {
    const iy = Math.floor(y);
    if (iy < 0 || iy >= WORLD_Y) return BlockId.Air;
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const mod = this.modifiedBlocks.get(`${ix},${iy},${iz}`);
    if (mod !== undefined) return mod;

    const cx = Math.floor(ix / CHUNK_SIZE);
    const cz = Math.floor(iz / CHUNK_SIZE);
    const ch = this.chunks.get(this.chunkKey(cx, cz));
    if (!ch) return BlockId.Air;
    const lx = ((ix % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((iz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return ch.blocks[this.localIdx(lx, iy, lz)] as BlockId;
  }

  public isSolid(x: number, y: number, z: number): boolean {
    const b = this.getBlock(x, y, z);
    if (b === BlockId.Air) return false;
    return !BLOCK_CATALOG[b]?.walkThrough;
  }

  public isOpaqueSolid(x: number, y: number, z: number): boolean {
    const b = this.getBlock(x, y, z);
    if (b === BlockId.Air) return false;
    return !BLOCK_CATALOG[b]?.transparent;
  }

  public isLiquid(x: number, y: number, z: number): BlockId | null {
    const b = this.getBlock(x, y, z);
    return BLOCK_CATALOG[b]?.liquid ? b : null;
  }

  public getSurfaceY(x: number, z: number): number {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    for (let y = WORLD_Y - 1; y >= 1; y--) {
      const b = this.getBlock(ix, y, iz);
      if (b !== BlockId.Air && !BLOCK_CATALOG[b]?.isLeaf && b !== BlockId.FlowerRed && !BLOCK_CATALOG[b]?.isCrop) {
        return y + 1;
      }
    }
    return this.sampleColumn(ix, iz).height + 1;
  }

  public setBlock(x: number, y: number, z: number, id: BlockId, record = true, rebuildNow = true) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    if (iy <= 0 || iy >= WORLD_Y) return;

    const key = `${ix},${iy},${iz}`;
    if (record) this.modifiedBlocks.set(key, id);

    if (BLOCK_CATALOG[id]?.isCrop) {
      this.plantedCrops.set(key, { x: ix, y: iy, z: iz, timer: 14 });
    } else {
      this.plantedCrops.delete(key);
    }

    const cx = Math.floor(ix / CHUNK_SIZE);
    const cz = Math.floor(iz / CHUNK_SIZE);
    const ch = this.chunks.get(this.chunkKey(cx, cz));
    if (!ch) return;

    const lx = ((ix % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((iz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const idx = this.localIdx(lx, iy, lz);
    if (ch.blocks[idx] === id) return;
    ch.blocks[idx] = id;
    ch.dirty = true;

    if (lx === 0) this.markDirty(cx - 1, cz);
    if (lx === CHUNK_SIZE - 1) this.markDirty(cx + 1, cz);
    if (lz === 0) this.markDirty(cx, cz - 1);
    if (lz === CHUNK_SIZE - 1) this.markDirty(cx, cz + 1);

    if (rebuildNow) this.flushDirtyChunks();
  }

  public updateCropGrowth(dt: number) {
    if (this.plantedCrops.size === 0) return;
    for (const [key, crop] of this.plantedCrops.entries()) {
      crop.timer -= dt;
      if (crop.timer <= 0) {
        crop.timer = 16;
        const b = this.getBlock(crop.x, crop.y, crop.z);
        const nextMap: Partial<Record<BlockId, BlockId>> = {
          [BlockId.CropWheat1]: BlockId.CropWheat2,
          [BlockId.CropWheat2]: BlockId.CropWheat3,
          [BlockId.CropBeet1]: BlockId.CropBeet2,
          [BlockId.CropBeet2]: BlockId.CropBeet3,
          [BlockId.CropCarrot1]: BlockId.CropCarrot2,
          [BlockId.CropCarrot2]: BlockId.CropCarrot3,
          [BlockId.CropMelon1]: BlockId.CropMelon2,
          [BlockId.CropMelon2]: BlockId.CropMelon3,
          [BlockId.CropPumpkin1]: BlockId.CropPumpkin2,
          [BlockId.CropPumpkin2]: BlockId.CropPumpkin3,
        };
        const next = nextMap[b];
        if (next) {
          this.setBlock(crop.x, crop.y, crop.z, next, true, true);
        } else {
          this.plantedCrops.delete(key);
        }
      }
    }
  }

  private markDirty(cx: number, cz: number) {
    const ch = this.chunks.get(this.chunkKey(cx, cz));
    if (ch) ch.dirty = true;
  }

  public flushDirtyChunks() {
    for (const ch of this.chunks.values()) {
      if (ch.dirty) {
        this.buildChunkMesh(ch);
        ch.dirty = false;
      }
    }
  }

  public updateAround(px: number, pz: number, radius: number, maxNewPerFrame = 2) {
    const centerCx = Math.floor(px / CHUNK_SIZE);
    const centerCz = Math.floor(pz / CHUNK_SIZE);

    const unloadDist = radius + 2;
    for (const [key, ch] of this.chunks.entries()) {
      if (Math.abs(ch.cx - centerCx) > unloadDist || Math.abs(ch.cz - centerCz) > unloadDist) {
        this.disposeChunkMeshes(ch);
        this.chunks.delete(key);
      }
    }

    let loaded = 0;
    for (let r = 0; r <= radius && loaded < maxNewPerFrame; r++) {
      for (let dx = -r; dx <= r && loaded < maxNewPerFrame; dx++) {
        for (let dz = -r; dz <= r && loaded < maxNewPerFrame; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const cx = centerCx + dx;
          const cz = centerCz + dz;
          const key = this.chunkKey(cx, cz);
          if (!this.chunks.has(key)) {
            this.generateChunk(cx, cz);
            loaded++;
          }
        }
      }
    }

    this.flushDirtyChunks();
  }

  public ensureSpawnChunks(px: number, pz: number, radius = 3) {
    this.updateAround(px, pz, radius, 64);
  }

  private generateChunk(cx: number, cz: number) {
    const blocks = new Uint8Array(CHUNK_SIZE * WORLD_Y * CHUNK_SIZE);
    const wx0 = cx * CHUNK_SIZE;
    const wz0 = cz * CHUNK_SIZE;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        const { biome, height } = this.sampleColumn(wx, wz);

        for (let y = 0; y <= height; y++) {
          let b = BlockId.Stone;
          if (y === 0) b = BlockId.Stone;
          else if (y < height - 2) b = this.pickUndergroundBlock(wx, y, wz);
          else if (y < height)
            b = biome === 'desierto' || biome === 'oceano' || biome === 'isla' ? BlockId.Sand : BlockId.Dirt;
          else {
            if (biome === 'desierto' || biome === 'isla') b = BlockId.Sand;
            else if (biome === 'tundra') b = hash2D(wx, wz, this.seed + 55) > 0.75 ? BlockId.Ice : BlockId.Snow;
            else if (biome === 'oceano') b = BlockId.Sand;
            else b = BlockId.Grass;
          }
          blocks[this.localIdx(lx, y, lz)] = b;
        }

        if (height < WATER_LEVEL) {
          for (let y = height + 1; y <= WATER_LEVEL; y++) {
            blocks[this.localIdx(lx, y, lz)] = BlockId.Water;
          }
        }

        // Biome-Adaptive Trees (Oak, Apple Tree, Pine/Spruce, Palm/Acacia!)
        if (height > WATER_LEVEL && lx >= 2 && lx <= 13 && lz >= 2 && lz <= 13 && Math.hypot(wx, wz) > 8) {
          const r = hash2D(wx, wz, this.seed + 911);
          if (biome === 'pradera') {
            if (r > 0.991) this.stampBiomeTree(blocks, lx, height + 1, lz, 'apple');
            else if (r > 0.985) this.stampBiomeTree(blocks, lx, height + 1, lz, 'oak');
            else if (r < 0.04) blocks[this.localIdx(lx, height + 1, lz)] = BlockId.FlowerRed;
          } else if (biome === 'bosque') {
            if (r > 0.988) this.stampBiomeTree(blocks, lx, height + 1, lz, 'apple');
            else if (r > 0.958) this.stampBiomeTree(blocks, lx, height + 1, lz, 'oak');
          } else if (biome === 'tundra') {
            if (r > 0.978 && blocks[this.localIdx(lx, height, lz)] === BlockId.Snow) {
              this.stampBiomeTree(blocks, lx, height + 1, lz, 'pine');
            }
          } else if (biome === 'isla' || biome === 'desierto') {
            if (r > 0.989) this.stampBiomeTree(blocks, lx, height + 1, lz, 'palm');
          }
        }
      }
    }

    const ch: ChunkData = { cx, cz, blocks, opaque: null, transparent: null, emissive: null, dirty: true };
    this.chunks.set(this.chunkKey(cx, cz), ch);

    // Guarantee 1 accessible Apple Tree near spawn (10, -4) so Survival players can harvest apples immediately!
    if (cx === 0 && cz === -1) {
      const sy = this.sampleColumn(10, -4).height + 1;
      this.stampBiomeTree(blocks, 10, sy, 12, 'apple');
    }

    this.maybeGenerateSpacedStructures(cx, cz);

    // Re-apply saved/modified blocks
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        for (let y = 1; y < WORLD_Y; y++) {
          const mod = this.modifiedBlocks.get(`${wx},${y},${wz}`);
          if (mod !== undefined) ch.blocks[this.localIdx(lx, y, lz)] = mod;
        }
      }
    }

    this.markDirty(cx - 1, cz);
    this.markDirty(cx + 1, cz);
    this.markDirty(cx, cz - 1);
    this.markDirty(cx, cz + 1);
  }

  private pickUndergroundBlock(wx: number, y: number, wz: number): BlockId {
    const r = hash3D(wx, y, wz, this.seed + 505);
    if (y <= 6 && r < 0.025) return BlockId.UraniumOre;
    if (y <= 6 && r < 0.048) return BlockId.DiamondOre;
    if (y <= 9 && r < 0.075) return BlockId.GoldOre;
    if (y <= 10 && r < 0.115) return BlockId.LeadOre;
    if (y <= 12 && r < 0.15) return BlockId.SaltpeterOre;
    if (y <= 13 && r < 0.195) return BlockId.IronOre;
    if (r < 0.24) return BlockId.CoalOre;
    return BlockId.Stone;
  }

  private stampBiomeTree(
    blocks: Uint8Array,
    lx: number,
    y0: number,
    lz: number,
    kind: 'oak' | 'apple' | 'pine' | 'palm'
  ) {
    const trunkBlock = kind === 'pine' ? BlockId.PineWood : kind === 'palm' ? BlockId.PalmWood : BlockId.Wood;
    const leafBlock =
      kind === 'apple'
        ? BlockId.AppleLeaves
        : kind === 'pine'
        ? BlockId.PineLeaves
        : kind === 'palm'
        ? BlockId.PalmLeaves
        : BlockId.Leaves;

    const h = kind === 'pine' ? 6 : kind === 'palm' ? 5 : 4;
    for (let i = 0; i < h; i++) {
      if (y0 + i < WORLD_Y) blocks[this.localIdx(lx, y0 + i, lz)] = trunkBlock;
    }

    if (kind === 'pine') {
      // Conical spruce shape
      for (let dy = 2; dy <= h + 1; dy++) {
        const rad = dy >= h ? 1 : 2;
        for (let dx = -rad; dx <= rad; dx++) {
          for (let dz = -rad; dz <= rad; dz++) {
            if (Math.abs(dx) === rad && Math.abs(dz) === rad) continue;
            const nx = lx + dx; const ny = y0 + dy; const nz = lz + dz;
            if (nx >= 0 && nx < CHUNK_SIZE && nz >= 0 && nz < CHUNK_SIZE && ny < WORLD_Y) {
              if (blocks[this.localIdx(nx, ny, nz)] === BlockId.Air)
                blocks[this.localIdx(nx, ny, nz)] = leafBlock;
            }
          }
        }
      }
      return;
    }

    if (kind === 'palm') {
      // Tropical palm crown fronds
      const topY = y0 + h;
      for (let d = -2; d <= 2; d++) {
        if (lx + d >= 0 && lx + d < CHUNK_SIZE) blocks[this.localIdx(lx + d, topY, lz)] = leafBlock;
        if (lz + d >= 0 && lz + d < CHUNK_SIZE) blocks[this.localIdx(lx, topY, lz + d)] = leafBlock;
      }
      return;
    }

    // Oak & Apple tree lush canopy
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        for (let dy = h - 1; dy <= h + 1; dy++) {
          if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          if (dy === h + 1 && (Math.abs(dx) > 1 || Math.abs(dz) > 1)) continue;
          const nx = lx + dx; const ny = y0 + dy; const nz = lz + dz;
          if (nx >= 0 && nx < CHUNK_SIZE && nz >= 0 && nz < CHUNK_SIZE && ny < WORLD_Y) {
            if (blocks[this.localIdx(nx, ny, nz)] === BlockId.Air)
              blocks[this.localIdx(nx, ny, nz)] = leafBlock;
          }
        }
      }
    }
  }

  /**
   * Controlled infinite structure spacing:
   * - Underground Shelters: minimum 7 chunks apart (1 per 8x8 chunk sector, fixed inner offset)
   * - Villages (houses + animal farm): minimum 10 chunks apart (1 per 11x11 chunk sector)
   * - Sporadic Oil Stations & Missile Silos on separate non-overlapping sectors
   */
  private maybeGenerateSpacedStructures(cx: number, cz: number) {
    const key = this.chunkKey(cx, cz);
    if (this.spawnedStructureChunks.has(key)) return;
    if (cx === 0 && cz === 0) return;

    const wx = cx * CHUNK_SIZE + 8;
    const wz = cz * CHUNK_SIZE + 8;
    const { biome, height } = this.sampleColumn(wx, wz);
    if (biome === 'oceano' || height <= WATER_LEVEL + 1) return;

    // 1. Underground Fallout Shelters: exact 8-chunk grid -> guaranteed >= 7 chunks spacing!
    const vaultModX = ((cx % 8) + 8) % 8;
    const vaultModZ = ((cz % 8) + 8) % 8;
    if (vaultModX === 1 && vaultModZ === 7) {
      this.spawnedStructureChunks.add(key);
      const isAbandoned = hash2D(cx, cz, this.seed + 303) > 0.72 && !(cx === 1 && cz === -1);
      const res = stampStructure(
        isAbandoned ? 'refugio_abandonado' : 'refugio_subterraneo',
        wx,
        height + 1,
        wz,
        (x, y, z, b) => this.setBlock(x, y, z, b, true, false),
        this.seed
      );
      this.dispatchSpawnResult(res);
      return;
    }

    // 2. Villages & Animal Farms: exact 11-chunk grid -> guaranteed >= 10 chunks spacing!
    const vilModX = ((cx % 11) + 11) % 11;
    const vilModZ = ((cz % 11) + 11) % 11;
    if (vilModX === 10 && vilModZ === 0) {
      this.spawnedStructureChunks.add(key);
      const r1 = stampStructure('casa_comun', wx, height + 1, wz, (x, y, z, b) =>
        this.setBlock(x, y, z, b, true, false)
      );
      const r2 = stampStructure('granja_animales', wx - 11, height + 1, wz, (x, y, z, b) =>
        this.setBlock(x, y, z, b, true, false)
      );
      this.dispatchSpawnResult(r1);
      this.dispatchSpawnResult(r2);
      this.spawnHook?.onNaturalNpc('aldeano_herrero', wx + 4, height + 1, wz + 4);
      this.spawnHook?.onNaturalNpc('aldeano_granjero', wx - 4, height + 1, wz + 4);
      this.spawnHook?.onNaturalNpc('militar_moderno', wx, height + 1, wz + 6);
      return;
    }

    // 3. Sporadic City Buildings, Oil Stations, Nuclear Silos & Raider/Gunner camps
    const r = hash2D(cx, cz, this.seed + 7717);
    if (r > 0.965) {
      this.spawnedStructureChunks.add(key);
      const res = stampStructure('silo_nuclear', wx, height, wz, (x, y, z, b) =>
        this.setBlock(x, y, z, b, true, false)
      );
      this.dispatchSpawnResult(res);
      this.spawnHook?.onNaturalNpc('artillero', wx + 4, height + 1, wz + 2);
    } else if (r > 0.94) {
      this.spawnedStructureChunks.add(key);
      const res = stampStructure('estacion_petrolifera', wx, height + 1, wz, (x, y, z, b) =>
        this.setBlock(x, y, z, b, true, false)
      );
      this.dispatchSpawnResult(res);
      this.spawnHook?.onNaturalNpc('saqueador', wx + 4, height + 1, wz + 3);
    } else if (r > 0.91) {
      this.spawnedStructureChunks.add(key);
      const variants: Array<'edificio_ciudad_azul' | 'edificio_ciudad_terr' | 'edificio_ciudad_blanco'> = [
        'edificio_ciudad_azul',
        'edificio_ciudad_terr',
        'edificio_ciudad_blanco',
      ];
      const pick = variants[Math.abs(cx + cz) % variants.length];
      const res = stampStructure(pick, wx, height + 1, wz, (x, y, z, b) =>
        this.setBlock(x, y, z, b, true, false)
      );
      this.dispatchSpawnResult(res);
    } else if (r < 0.035 && biome === 'pradera') {
      // Wild classic animals grazing on meadows
      const wild: AnimalId[] = ['vaca', 'oveja', 'cerdo', 'caballo', 'conejo', 'lobo', 'gallina'];
      const a = wild[Math.abs(cx * 3 + cz * 7) % wild.length];
      this.spawnedStructureChunks.add(key);
      this.spawnHook?.onNaturalAnimal(a, wx, height + 1, wz);
    }
  }

  private dispatchSpawnResult(res: ReturnType<typeof stampStructure>) {
    if (!this.spawnHook) return;
    for (const f of res.furnitureToAdd) this.spawnHook.onNaturalFurniture(f.type, f.x, f.y, f.z, f.rotY);
    for (const vd of res.vaultDoorsToAdd) this.spawnHook.onNaturalVaultDoor(vd.vaultNumber, vd.x, vd.y, vd.z, vd.rotY);
    for (const a of res.animalsToAdd) this.spawnHook.onNaturalAnimal(a.type, a.x, a.y, a.z);
    for (const n of res.npcsToAdd) this.spawnHook.onNaturalNpc(n.type, n.x, n.y, n.z);
  }

  /**
   * Checks if position (x, y, z) is inside an intact iron/lead Vault shelter!
   */
  public hasVaultRoofOverhead(x: number, y: number, z: number): boolean {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    for (let cy = iy + 1; cy <= Math.min(WORLD_Y - 1, iy + 8); cy++) {
      const b = this.getBlock(ix, cy, iz);
      if (BLOCK_CATALOG[b]?.blocksRadiation && BLOCK_CATALOG[b]?.blocksShockwave) {
        return true;
      }
    }
    return false;
  }

  /**
   * 3-Ring Nuclear Physics:
   * - Ring 1 (r <= r1): Deep central crater (Vault Iron/Lead blocks survive!)
   * - Ring 2 (r1 < r <= r2): Radiation zone -> strips ALL tree leaves + yellows grass!
   * - Ring 3 (r2 < r <= r3): Outer shockwave -> shatters glass & light superficial damage (~10% outer blocks); Vault blocks immune!
   */
  public applyNuclear3Rings(cx: number, cy: number, cz: number, r1: number, r2: number, r3: number) {
    const minX = Math.floor(cx - r3);
    const maxX = Math.ceil(cx + r3);
    const minY = Math.max(1, Math.floor(cy - r1 * 0.85));
    const maxY = Math.min(WORLD_Y - 1, Math.ceil(cy + r3 * 0.7));
    const minZ = Math.floor(cz - r3);
    const maxZ = Math.ceil(cz + r3);

    for (let x = minX; x <= maxX; x++) {
      for (let z = minZ; z <= maxZ; z++) {
        const horizDist = Math.hypot(x - cx, z - cz);
        if (horizDist > r3) continue;

        for (let y = minY; y <= maxY; y++) {
          const b = this.getBlock(x, y, z);
          if (b === BlockId.Air || b === BlockId.Water) continue;
          const meta = BLOCK_CATALOG[b];
          if (meta?.blocksShockwave) continue; // Fallout Iron/Lead Vault blocks block blast!

          const dist3D = Math.hypot(x - cx, (y - cy) * 1.15, z - cz);

          if (dist3D <= r1) {
            // Ring 1: Total crater destruction
            this.setBlock(x, y, z, BlockId.Air, true, false);
          } else if (horizDist <= r2) {
            // Ring 2: Strip all leaves & turn grass yellow!
            if (meta?.isLeaf || meta?.isCrop || b === BlockId.FlowerRed) {
              this.setBlock(x, y, z, BlockId.Air, true, false);
            } else if (b === BlockId.Grass) {
              this.setBlock(x, y, z, BlockId.IrradiatedGrass, true, false);
            } else if (b === BlockId.Glass) {
              this.setBlock(x, y, z, BlockId.Air, true, false);
            }
          } else if (horizDist <= r3) {
            // Ring 3: Shockwave -> shatters windows & light superficial damage only
            if (b === BlockId.Glass) {
              this.setBlock(x, y, z, BlockId.Air, true, false);
            } else if (meta?.isLeaf && hash3D(x, y, z, 99) > 0.65) {
              this.setBlock(x, y, z, BlockId.Air, true, false);
            } else if (y > WATER_LEVEL + 2 && this.getBlock(x, y + 1, z) === BlockId.Air && hash3D(x, y, z, 41) > 0.91) {
              // Minor superficial chipping on exposed building tops/edges without erasing buildings
              if (b !== BlockId.Dirt && b !== BlockId.Grass && b !== BlockId.Stone && b !== BlockId.Sand) {
                this.setBlock(x, y, z, BlockId.Air, true, false);
              }
            }
          }
        }
      }
    }
    this.flushDirtyChunks();
  }

  public carveSimpleCrater(cx: number, cy: number, cz: number, radius: number) {
    const r2 = radius * radius;
    for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
      for (let y = Math.max(1, Math.floor(cy - radius)); y <= Math.min(WORLD_Y - 1, Math.ceil(cy + radius)); y++) {
        for (let z = Math.floor(cz - radius); z <= Math.ceil(cz + radius); z++) {
          if ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 <= r2) {
            const b = this.getBlock(x, y, z);
            if (b !== BlockId.Air && b !== BlockId.Water && !BLOCK_CATALOG[b]?.blocksShockwave) {
              this.setBlock(x, y, z, BlockId.Air, true, false);
            }
          }
        }
      }
    }
    this.flushDirtyChunks();
  }

  /**
   * irradiatePatch: used by Radioactive Liquid buckets to yellow nearby grass & strip nearby leaves!
   */
  public irradiatePatch(cx: number, cy: number, cz: number, radius = 3) {
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -2; dy <= 4; dy++) {
        for (let dz = -radius; dz <= radius; dz++) {
          if (dx * dx + dz * dz > radius * radius) continue;
          const b = this.getBlock(cx + dx, cy + dy, cz + dz);
          if (b === BlockId.Grass) this.setBlock(cx + dx, cy + dy, cz + dz, BlockId.IrradiatedGrass, true, false);
          else if (BLOCK_CATALOG[b]?.isLeaf) this.setBlock(cx + dx, cy + dy, cz + dz, BlockId.Air, true, false);
        }
      }
    }
    this.flushDirtyChunks();
  }

  private disposeChunkMeshes(ch: ChunkData) {
    if (ch.opaque) { this.group.remove(ch.opaque); ch.opaque.geometry.dispose(); ch.opaque = null; }
    if (ch.transparent) { this.group.remove(ch.transparent); ch.transparent.geometry.dispose(); ch.transparent = null; }
    if (ch.emissive) { this.group.remove(ch.emissive); ch.emissive.geometry.dispose(); ch.emissive = null; }
  }

  /**
   * 0-GPU-Cost Vertex Ambient Occlusion (Vertex AO) for realistic corner depth
   */
  private vertexAO(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    vx: number,
    vy: number,
    vz: number
  ): number {
    const sx = vx === 0 ? -1 : 1;
    const sy = vy === 0 ? -1 : 1;
    const sz = vz === 0 ? -1 : 1;

    let occ = 0;
    if (ny !== 0) {
      const s1 = this.isOpaqueSolid(x + sx, y + ny, z) ? 1 : 0;
      const s2 = this.isOpaqueSolid(x, y + ny, z + sz) ? 1 : 0;
      const c = this.isOpaqueSolid(x + sx, y + ny, z + sz) ? 1 : 0;
      occ = s1 && s2 ? 3 : s1 + s2 + c;
    } else if (nx !== 0) {
      const s1 = this.isOpaqueSolid(x + nx, y + sy, z) ? 1 : 0;
      const s2 = this.isOpaqueSolid(x + nx, y, z + sz) ? 1 : 0;
      const c = this.isOpaqueSolid(x + nx, y + sy, z + sz) ? 1 : 0;
      occ = s1 && s2 ? 3 : s1 + s2 + c;
    } else {
      const s1 = this.isOpaqueSolid(x + sx, y, z + nz) ? 1 : 0;
      const s2 = this.isOpaqueSolid(x, y + sy, z + nz) ? 1 : 0;
      const c = this.isOpaqueSolid(x + sx, y + sy, z + nz) ? 1 : 0;
      occ = s1 && s2 ? 3 : s1 + s2 + c;
    }
    return 1 - occ * 0.11;
  }

  private buildChunkMesh(ch: ChunkData) {
    this.disposeChunkMeshes(ch);

    const opPos: number[] = []; const opUv: number[] = []; const opCol: number[] = []; const opIdx: number[] = [];
    const trPos: number[] = []; const trUv: number[] = []; const trCol: number[] = []; const trIdx: number[] = [];
    const emPos: number[] = []; const emUv: number[] = []; const emCol: number[] = []; const emIdx: number[] = [];

    const wx0 = ch.cx * CHUNK_SIZE;
    const wz0 = ch.cz * CHUNK_SIZE;
    const du = 1 / ATLAS_COLS;
    const dv = 1 / ATLAS_ROWS;
    const eps = 0.0012;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let y = 0; y < WORLD_Y; y++) {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
          const block = ch.blocks[this.localIdx(lx, y, lz)] as BlockId;
          if (block === BlockId.Air) continue;

          const meta = BLOCK_CATALOG[block];
          const isTrans = !!meta?.transparent;
          const isEmissive = !!meta?.emissive;

          const pos = isEmissive ? emPos : isTrans ? trPos : opPos;
          const uv = isEmissive ? emUv : isTrans ? trUv : opUv;
          const col = isEmissive ? emCol : isTrans ? trCol : opCol;
          const idx = isEmissive ? emIdx : isTrans ? trIdx : opIdx;

          const wx = wx0 + lx;
          const wz = wz0 + lz;

          for (const face of FACES) {
            const nx = wx + face.dir[0];
            const ny = y + face.dir[1];
            const nz = wz + face.dir[2];

            const neighbor = this.getBlock(nx, ny, nz);
            if (neighbor !== BlockId.Air) {
              const nTrans = !!BLOCK_CATALOG[neighbor]?.transparent;
              if (!isTrans && !nTrans) continue;
              if (isTrans && neighbor === block) continue;
              if (meta?.liquid && !nTrans) continue;
            }

            const tile = getTileForFace(block, face.faceType);
            const tCol = tile % ATLAS_COLS;
            const tRow = Math.floor(tile / ATLAS_COLS);
            const u0 = tCol * du + eps;
            const u1 = (tCol + 1) * du - eps;
            const vTop = 1 - tRow * dv - eps;
            const vBot = 1 - (tRow + 1) * dv + eps;

            const baseVert = pos.length / 3;
            const yOffset = meta?.liquid && face.faceType === 'top' ? -0.08 : 0;

            for (const [vx, vy, vz, cu, cv] of face.corners) {
              pos.push(wx + vx, y + vy + (vy === 1 ? yOffset : 0), wz + vz);
              uv.push(cu === 0 ? u0 : u1, cv === 0 ? vBot : vTop);
              const ao = isTrans || isEmissive
                ? 1.0
                : this.vertexAO(wx, y, wz, face.dir[0], face.dir[1], face.dir[2], vx, vy, vz);
              const s = isEmissive ? 1.0 : face.shade * ao;
              col.push(s, s, s);
            }

            idx.push(baseVert, baseVert + 1, baseVert + 2, baseVert, baseVert + 2, baseVert + 3);
          }
        }
      }
    }

    const makeMesh = (p: number[], u: number[], c: number[], i: number[], mat: THREE.MeshBasicMaterial) => {
      if (p.length === 0) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      geo.setIndex(i);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = true;
      this.group.add(mesh);
      return mesh;
    };

    ch.opaque = makeMesh(opPos, opUv, opCol, opIdx, this.opaqueMaterial);
    ch.transparent = makeMesh(trPos, trUv, trCol, trIdx, this.transparentMaterial);
    ch.emissive = makeMesh(emPos, emUv, emCol, emIdx, this.emissiveMaterial);
  }

  public raycast(origin: THREE.Vector3, direction: THREE.Vector3, maxDist = 8.5, includeLiquids = false): VoxelHit | null {
    const step = 0.08;
    const pos = origin.clone();
    const prev = new THREE.Vector3(Math.floor(pos.x), Math.floor(pos.y), Math.floor(pos.z));

    for (let d = 0.2; d <= maxDist; d += step) {
      pos.copy(origin).addScaledVector(direction, d);
      const bx = Math.floor(pos.x);
      const by = Math.floor(pos.y);
      const bz = Math.floor(pos.z);

      if (bx !== prev.x || by !== prev.y || bz !== prev.z) {
        const b = this.getBlock(bx, by, bz);
        if (b !== BlockId.Air && (includeLiquids || !BLOCK_CATALOG[b]?.liquid)) {
          return {
            blockPos: new THREE.Vector3(bx, by, bz),
            placePos: prev.clone(),
            blockId: b,
          };
        }
        prev.set(bx, by, bz);
      }
    }
    return null;
  }
}
