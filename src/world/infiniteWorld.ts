import * as THREE from 'three';
import { MAX_BUILD_Y } from '../config/version';
import { AnimalId, BlockId, ChestSlotEntry, FurnitureId, NpcId, NuclearEpicenterRecord, StructureId, VaultProtectedBox } from '../types';
import { BLOCK_CATALOG, FLOWER_BLOCKS, isFlowerBlock } from '../data/catalog';
import { ATLAS_COLS, ATLAS_ROWS, getTileForFace } from '../engine/textures';
import { fbm2D, hash2D, hash3D, ridgedNoise2D } from './noise';
import { stampStructure } from './structures';

export const CHUNK_SIZE = 16;
export const SECTION_SIZE = 16;
export const WORLD_Y = MAX_BUILD_Y; // 300 blocks max build height!
export const NUM_SECTIONS = Math.ceil(WORLD_Y / SECTION_SIZE); // 19 sparse vertical 16x16x16 sub-chunks
export const WATER_LEVEL = 12;

export type BiomeType = 'pradera' | 'bosque' | 'desierto' | 'tundra' | 'oceano' | 'isla' | 'montana';

interface ChunkData {
  cx: number;
  cz: number;
  /** Sparse vertical 16x16x16 sub-chunks: null = all Air (0 bytes allocated for high empty air!) */
  sections: Array<Uint8Array | null>;
  highestSolidY: Uint16Array; // 16x16 cached top Y (by + 1) up to 300 for 60 FPS rain occlusion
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
  onNaturalSiloMissile?: (x: number, y: number, z: number) => void;
  onNaturalChestLoot?: (x: number, y: number, z: number, entries: ChestSlotEntry[]) => void;
  onNaturalVaultBox?: (box: VaultProtectedBox) => void;
  onNuclearChunkDamaged?: (wx: number, wy: number, wz: number) => void;
  isBlockProtected?: (x: number, y: number, z: number) => boolean;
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

interface LiquidFlowTask {
  x: number;
  y: number;
  z: number;
  blockId: BlockId;
  level: number;
  delay: number;
}

interface PendingNuclearWave {
  cx: number;
  cy: number;
  cz: number;
  r1: number;
  r2: number;
  r3: number;
  currentRadius: number;
  expandSpeed: number;
  chunkQueue: Array<{ cx: number; cz: number; dist: number }>;
}

const LIQUID_PROPS: Partial<Record<BlockId, { maxSpread: number; tickDelay: number }>> = {
  [BlockId.Water]: { maxSpread: 7, tickDelay: 0.14 },
  [BlockId.Gasoline]: { maxSpread: 7, tickDelay: 0.14 },
  [BlockId.AppleJuice]: { maxSpread: 6, tickDelay: 0.16 },
  [BlockId.MilkLiquid]: { maxSpread: 5, tickDelay: 0.22 },
  [BlockId.PoisonLiquid]: { maxSpread: 5, tickDelay: 0.22 },
  [BlockId.RadioactiveLiquid]: { maxSpread: 5, tickDelay: 0.24 },
  [BlockId.Oil]: { maxSpread: 4, tickDelay: 0.36 },
  [BlockId.Lava]: { maxSpread: 4, tickDelay: 0.38 },
};

const BUILDING_DESTRUCTIBLE_BLOCKS = new Set<BlockId>([
  BlockId.Planks,
  BlockId.Brick,
  BlockId.Cobble,
  BlockId.CityCyan,
  BlockId.CityTerracotta,
  BlockId.CityWhite,
  BlockId.Wood,
  BlockId.PineWood,
  BlockId.PalmWood,
  BlockId.Stairs,
  BlockId.TorchBlock,
  BlockId.Fence,
  BlockId.DoorClosed,
  BlockId.DoorClosedTop,
  BlockId.DoorOpen,
  BlockId.DoorOpenTop,
  BlockId.ConcreteYellow,
  BlockId.ConcretePurple,
  BlockId.ConcreteRed,
  BlockId.ConcreteOrange,
  BlockId.ConcreteWhite,
  BlockId.ConcreteBlack,
  BlockId.ConcreteGray,
  BlockId.ConcreteLightGray,
  BlockId.ConcreteBlue,
  BlockId.ConcreteLightBlue,
  BlockId.ConcreteCyan,
  BlockId.ConcreteGreen,
  BlockId.ConcreteLime,
  BlockId.ConcretePink,
  BlockId.ConcreteMagenta,
  BlockId.ConcreteBrown,
]);

export class InfiniteVoxelWorld {
  public readonly group = new THREE.Group();
  public seed = 2002026;
  private chunks = new Map<string, ChunkData>();
  private spawnedStructureChunks = new Set<string>();
  public readonly modifiedBlocks = new Map<string, BlockId>();
  private chunkModifiedMap = new Map<string, Map<string, BlockId>>();
  public readonly plantedCrops = new Map<string, { x: number; y: number; z: number; timer: number }>();

  // Natural liquid flow simulation (tick queue + per-cell height level)
  private liquidLevels = new Map<string, number>();
  private liquidQueue: LiquidFlowTask[] = [];
  private liquidQueuedKeys = new Set<string>();

  // Progressive chunk-batched nuclear wave effects (180/200 block radius, zero frame freeze!)
  private activeNuclearWaves: PendingNuclearWave[] = [];
  private nuclearHistory: NuclearEpicenterRecord[] = [];

  public exportNuclearHistory(): NuclearEpicenterRecord[] {
    return this.nuclearHistory.map((h) => ({ ...h }));
  }

  public importNuclearHistory(list: NuclearEpicenterRecord[]) {
    this.nuclearHistory = list.slice(-10).map((h) => ({ ...h }));
  }

  constructor(
    private opaqueMaterial: THREE.MeshBasicMaterial,
    private transparentMaterial: THREE.MeshBasicMaterial,
    private emissiveMaterial: THREE.MeshBasicMaterial,
    private spawnHook?: WorldSpawnHook
  ) {}

  private chunkKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  private sectionIdx(lx: number, ly: number, lz: number): number {
    return (ly * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
  }

  private getChunkBlock(ch: ChunkData, lx: number, y: number, lz: number): BlockId {
    if (y < 0 || y >= WORLD_Y) return BlockId.Air;
    const sec = ch.sections[y >> 4];
    if (!sec) return BlockId.Air;
    return sec[this.sectionIdx(lx, y & 15, lz)] as BlockId;
  }

  private setChunkBlock(ch: ChunkData, lx: number, y: number, lz: number, id: BlockId): boolean {
    if (y < 0 || y >= WORLD_Y) return false;
    const sIdx = y >> 4;
    let sec = ch.sections[sIdx];
    if (!sec) {
      if (id === BlockId.Air) return false;
      sec = new Uint8Array(CHUNK_SIZE * SECTION_SIZE * CHUNK_SIZE);
      ch.sections[sIdx] = sec;
    }
    const idx = this.sectionIdx(lx, y & 15, lz);
    if (sec[idx] === id) return false;
    sec[idx] = id;
    return true;
  }

  private recordModification(x: number, y: number, z: number, id: BlockId) {
    const key = `${x},${y},${z}`;
    this.modifiedBlocks.set(key, id);
    const ck = this.chunkKey(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE));
    let bucket = this.chunkModifiedMap.get(ck);
    if (!bucket) {
      bucket = new Map();
      this.chunkModifiedMap.set(ck, bucket);
    }
    bucket.set(key, id);
  }

  public getLoadedChunkCount(): number {
    return this.chunks.size;
  }

  public reset(newSeed?: number) {
    for (const c of this.chunks.values()) this.disposeChunkMeshes(c);
    this.chunks.clear();
    this.spawnedStructureChunks.clear();
    this.modifiedBlocks.clear();
    this.chunkModifiedMap.clear();
    this.plantedCrops.clear();
    this.liquidLevels.clear();
    this.liquidQueue = [];
    this.liquidQueuedKeys.clear();
    this.activeNuclearWaves = [];
    this.nuclearHistory = [];
    if (newSeed !== undefined) this.seed = newSeed;
  }

  public applySavedModifications(mods: Array<[number, number, number, BlockId]>) {
    for (const [x, y, z, b] of mods) {
      this.recordModification(x, y, z, b);
      const cx = Math.floor(x / CHUNK_SIZE);
      const cz = Math.floor(z / CHUNK_SIZE);
      const ch = this.chunks.get(this.chunkKey(cx, cz));
      if (ch && y >= 0 && y < WORLD_Y) {
        const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        this.setChunkBlock(ch, lx, y, lz, b);
        this.updateColumnHeight(ch, lx, lz);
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
    const continent = fbm2D(wx * 0.011, wz * 0.011, this.seed, 3);
    const temp = fbm2D(wx * 0.0085 + 110, wz * 0.0085 - 60, this.seed + 31, 2);
    const moisture = fbm2D(wx * 0.011 - 80, wz * 0.011 + 120, this.seed + 73, 2);
    const detail = fbm2D(wx * 0.052, wz * 0.052, this.seed + 19, 2);

    if (distOrigin < 44 && wx > 30) {
      const t = Math.min(1, (wx - 30) / 8);
      return { biome: 'oceano', height: Math.round(14 - t * 6) };
    }
    if (distOrigin < 26) {
      return { biome: 'pradera', height: 14 };
    }

    if (continent < 0.38) {
      if (continent > 0.33 && detail > 0.6) {
        return { biome: 'isla', height: Math.round(13 + detail * 2.5) };
      }
      return { biome: 'oceano', height: Math.round(6 + continent * 10) };
    }

    // Multi-scale Mountains (small hills, medium mountains & large alpine snowy peaks)
    // Smoothly fade mountains in inland (continent > 0.44) so beaches & oceans stay untouched!
    const inlandFactor = Math.max(0, Math.min(1, (continent - 0.42) / 0.16));
    const spawnFade = Math.max(0, Math.min(1, (distOrigin - 26) / 28));
    const mRegion = fbm2D(wx * 0.0065 + 240, wz * 0.0065 - 190, this.seed + 149, 2);
    const ridge = ridgedNoise2D(wx * 0.018, wz * 0.018, this.seed + 263, 3);
    const smallHill = Math.max(0, ridge - 0.35) * 14;
    const medMountain = mRegion > 0.48 ? Math.pow((mRegion - 0.48) / 0.52, 1.3) * ridge * 40 : 0;
    const largePeak = mRegion > 0.64 ? Math.pow((mRegion - 0.64) / 0.36, 1.6) * ridge * 78 : 0;
    const mountainLift = (smallHill + medMountain + largePeak) * inlandFactor * spawnFade;

    let biome: BiomeType = 'pradera';
    if (mountainLift > 22) biome = 'montana';
    else if (temp < 0.34) biome = 'tundra';
    else if (temp > 0.66 && moisture < 0.5) biome = 'desierto';
    else if (moisture > 0.56) biome = 'bosque';

    const baseH = 13 + (continent - 0.38) * 12 + (detail - 0.5) * 3.5 + mountainLift;
    return { biome, height: Math.max(WATER_LEVEL + 1, Math.min(WORLD_Y - 24, Math.round(baseH))) };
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
    return this.getChunkBlock(ch, lx, iy, lz);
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

  private isRainBlockingBlock(b: BlockId): boolean {
    if (b === BlockId.Air) return false;
    const meta = BLOCK_CATALOG[b];
    if (!meta) return true;
    if (meta.liquid || meta.walkThrough || meta.isCrop) return false;
    return true;
  }

  private updateColumnHeight(ch: ChunkData, lx: number, lz: number) {
    let top = 0;
    for (let s = NUM_SECTIONS - 1; s >= 0 && top === 0; s--) {
      const sec = ch.sections[s];
      if (!sec) continue;
      const baseY = s << 4;
      const maxLy = Math.min(SECTION_SIZE - 1, WORLD_Y - 1 - baseY);
      for (let ly = maxLy; ly >= 0; ly--) {
        const b = sec[this.sectionIdx(lx, ly, lz)] as BlockId;
        if (this.isRainBlockingBlock(b)) {
          top = baseY + ly + 1;
          break;
        }
      }
    }
    ch.highestSolidY[lz * CHUNK_SIZE + lx] = top;
  }

  private recomputeChunkHeightMap(ch: ChunkData) {
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        this.updateColumnHeight(ch, lx, lz);
      }
    }
  }

  /**
   * O(1) cached highest solid/roof Y coordinate (top surface = by + 1) at world column (x, z).
   * Used for per-column rain occlusion at 60 FPS on Android and NPC roof detection.
   */
  public getHighestSolidY(x: number, z: number): number {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const cx = Math.floor(ix / CHUNK_SIZE);
    const cz = Math.floor(iz / CHUNK_SIZE);
    const ch = this.chunks.get(this.chunkKey(cx, cz));
    if (!ch) {
      return this.sampleColumn(ix, iz).height + 1;
    }
    const lx = ((ix % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((iz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return ch.highestSolidY[lz * CHUNK_SIZE + lx];
  }

  public getSurfaceY(x: number, z: number): number {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const cx = Math.floor(ix / CHUNK_SIZE);
    const cz = Math.floor(iz / CHUNK_SIZE);
    const ch = this.chunks.get(this.chunkKey(cx, cz));
    if (!ch) return this.sampleColumn(ix, iz).height + 1;
    const lx = ((ix % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((iz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const startY = Math.min(WORLD_Y - 1, Math.max(1, ch.highestSolidY[lz * CHUNK_SIZE + lx]));
    for (let y = startY; y >= 1; y--) {
      const b = this.getBlock(ix, y, iz);
      if (b !== BlockId.Air && !BLOCK_CATALOG[b]?.isLeaf && !isFlowerBlock(b) && !BLOCK_CATALOG[b]?.isCrop) {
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
    if (record) this.recordModification(ix, iy, iz, id);

    if (BLOCK_CATALOG[id]?.isCrop) {
      this.plantedCrops.set(key, { x: ix, y: iy, z: iz, timer: 14 });
    } else {
      this.plantedCrops.delete(key);
    }

    // Trigger natural liquid flow when a liquid is placed or a neighbor block is cleared!
    if (record) {
      if (BLOCK_CATALOG[id]?.liquid) {
        if (!this.liquidLevels.has(key)) this.liquidLevels.set(key, 0);
        this.enqueueLiquidFlow(ix, iy, iz, id, this.liquidLevels.get(key) ?? 0);
      } else {
        this.liquidLevels.delete(key);
        if (id === BlockId.Air) {
          this.wakeAdjacentLiquids(ix, iy, iz);
        }
      }
    }

    const cx = Math.floor(ix / CHUNK_SIZE);
    const cz = Math.floor(iz / CHUNK_SIZE);
    const ch = this.chunks.get(this.chunkKey(cx, cz));
    if (!ch) return;

    const lx = ((ix % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((iz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    if (!this.setChunkBlock(ch, lx, iy, lz, id)) return;
    this.updateColumnHeight(ch, lx, lz);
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

  public flushDirtyChunks(maxCount = Infinity) {
    let rebuilt = 0;
    for (const ch of this.chunks.values()) {
      if (ch.dirty) {
        this.buildChunkMesh(ch);
        ch.dirty = false;
        rebuilt++;
        if (rebuilt >= maxCount) break;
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
    const ch: ChunkData = {
      cx,
      cz,
      sections: new Array<Uint8Array | null>(NUM_SECTIONS).fill(null),
      highestSolidY: new Uint16Array(CHUNK_SIZE * CHUNK_SIZE),
      opaque: null,
      transparent: null,
      emissive: null,
      dirty: true,
    };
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
          else if (y < height) {
            if (height >= 36) b = BlockId.Stone;
            else b = biome === 'desierto' || biome === 'oceano' || biome === 'isla' ? BlockId.Sand : BlockId.Dirt;
          } else {
            if (height >= 48) b = BlockId.Snow; // High alpine mountain snowy peaks!
            else if (height >= 36) b = BlockId.Stone; // Rocky mountain cliffs
            else if (biome === 'desierto' || biome === 'isla') b = BlockId.Sand;
            else if (biome === 'tundra') b = hash2D(wx, wz, this.seed + 55) > 0.75 ? BlockId.Ice : BlockId.Snow;
            else if (biome === 'oceano') b = BlockId.Sand;
            else b = BlockId.Grass;
          }
          this.setChunkBlock(ch, lx, y, lz, b);
        }

        if (height < WATER_LEVEL) {
          for (let y = height + 1; y <= WATER_LEVEL; y++) {
            this.setChunkBlock(ch, lx, y, lz, BlockId.Water);
          }
        }

        // Biome-Adaptive Trees & 10 Colored Flowers in Meadows/Forests!
        if (height > WATER_LEVEL && height < 44 && lx >= 2 && lx <= 13 && lz >= 2 && lz <= 13 && Math.hypot(wx, wz) > 8) {
          const r = hash2D(wx, wz, this.seed + 911);
          if (biome === 'pradera') {
            if (r > 0.991) this.stampBiomeTree(ch, lx, height + 1, lz, 'apple');
            else if (r > 0.985) this.stampBiomeTree(ch, lx, height + 1, lz, 'oak');
            else if (r < 0.065) {
              const fIdx = Math.floor(hash2D(wx * 3 + 7, wz * 5 - 11, this.seed + 4321) * FLOWER_BLOCKS.length);
              this.setChunkBlock(ch, lx, height + 1, lz, FLOWER_BLOCKS[fIdx % FLOWER_BLOCKS.length]);
            }
          } else if (biome === 'bosque') {
            if (r > 0.988) this.stampBiomeTree(ch, lx, height + 1, lz, 'apple');
            else if (r > 0.958) this.stampBiomeTree(ch, lx, height + 1, lz, 'oak');
            else if (r < 0.045) {
              const fIdx = Math.floor(hash2D(wx * 7 - 3, wz * 3 + 13, this.seed + 4321) * FLOWER_BLOCKS.length);
              this.setChunkBlock(ch, lx, height + 1, lz, FLOWER_BLOCKS[fIdx % FLOWER_BLOCKS.length]);
            }
          } else if (biome === 'tundra' || (biome === 'montana' && height < 36)) {
            if (r > 0.978) {
              this.stampBiomeTree(ch, lx, height + 1, lz, 'pine');
            }
          } else if (biome === 'isla' || biome === 'desierto') {
            if (r > 0.989) this.stampBiomeTree(ch, lx, height + 1, lz, 'palm');
          }
        }
      }
    }

    this.chunks.set(this.chunkKey(cx, cz), ch);

    // Guarantee 1 accessible Apple Tree near spawn (10, -4) so Survival players can harvest apples immediately!
    if (cx === 0 && cz === -1) {
      const sy = this.sampleColumn(10, -4).height + 1;
      this.stampBiomeTree(ch, 10, sy, 12, 'apple');
    }

    this.maybeGenerateSpacedStructures(cx, cz);

    // Fast O(modsInChunk) re-apply of saved/modified blocks (never iterates 300 empty air layers!)
    const modBucket = this.chunkModifiedMap.get(this.chunkKey(cx, cz));
    if (modBucket) {
      for (const [key, mod] of modBucket.entries()) {
        const parts = key.split(',');
        const wx = Number(parts[0]);
        const y = Number(parts[1]);
        const wz = Number(parts[2]);
        const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        this.setChunkBlock(ch, lx, y, lz, mod);
      }
    }

    // Apply any historical nuclear blast effects to newly streamed chunks within 100 blocks
    for (const nh of this.nuclearHistory) {
      const dist = Math.hypot(wx0 + 8 - nh.cx, wz0 + 8 - nh.cz);
      if (dist <= nh.r3 + CHUNK_SIZE) {
        this.applyNuclearToChunk(ch, nh.cx, nh.cy, nh.cz, nh.r1, nh.r2, nh.r3);
      }
    }

    this.recomputeChunkHeightMap(ch);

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
    ch: ChunkData,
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
      if (y0 + i < WORLD_Y) this.setChunkBlock(ch, lx, y0 + i, lz, trunkBlock);
    }

    if (kind === 'pine') {
      for (let dy = 2; dy <= h + 1; dy++) {
        const rad = dy >= h ? 1 : 2;
        for (let dx = -rad; dx <= rad; dx++) {
          for (let dz = -rad; dz <= rad; dz++) {
            if (Math.abs(dx) === rad && Math.abs(dz) === rad) continue;
            const nx = lx + dx; const ny = y0 + dy; const nz = lz + dz;
            if (nx >= 0 && nx < CHUNK_SIZE && nz >= 0 && nz < CHUNK_SIZE && ny < WORLD_Y) {
              if (this.getChunkBlock(ch, nx, ny, nz) === BlockId.Air)
                this.setChunkBlock(ch, nx, ny, nz, leafBlock);
            }
          }
        }
      }
      return;
    }

    if (kind === 'palm') {
      const topY = y0 + h;
      for (let d = -2; d <= 2; d++) {
        if (lx + d >= 0 && lx + d < CHUNK_SIZE) this.setChunkBlock(ch, lx + d, topY, lz, leafBlock);
        if (lz + d >= 0 && lz + d < CHUNK_SIZE) this.setChunkBlock(ch, lx, topY, lz + d, leafBlock);
      }
      return;
    }

    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        for (let dy = h - 1; dy <= h + 1; dy++) {
          if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          if (dy === h + 1 && (Math.abs(dx) > 1 || Math.abs(dz) > 1)) continue;
          const nx = lx + dx; const ny = y0 + dy; const nz = lz + dz;
          if (nx >= 0 && nx < CHUNK_SIZE && nz >= 0 && nz < CHUNK_SIZE && ny < WORLD_Y) {
            if (this.getChunkBlock(ch, nx, ny, nz) === BlockId.Air)
              this.setChunkBlock(ch, nx, ny, nz, leafBlock);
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

    // 0. MASSIVE MULTI-CHUNK MEGACITIES (24×24 chunks = 384×384 blocks per metropolis, streamed chunk-by-chunk!)
    // Placed on a 48×48 chunk macro-grid starting at offset [4..27] so spawn (0,0) stays clear while exploring
    // reveals gigantic interconnected cities with avenues, intersections, parks & 14+ building typologies!
    const megaX = ((cx % 48) + 48) % 48;
    const megaZ = ((cz % 48) + 48) % 48;
    if (megaX >= 4 && megaX < 28 && megaZ >= 4 && megaZ < 28) {
      this.spawnedStructureChunks.add(key);
      this.generateMegacityChunk(cx, cz, megaX - 4, megaZ - 4);
      return;
    }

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

  /**
   * Streams 1 chunk (16×16) of a colossal 24×24-chunk Megacity at 60 FPS:
   * - Wide Concrete Avenues (RoadConcrete) & Sidewalks along chunk borders
   * - Street lamps at intersections
   * - Zoned districts: Downtown Skyscrapers (core), Commercial/Civic (mid), Residential/Industrial (outer) + Urban Parks
   */
  private generateMegacityChunk(cx: number, cz: number, localCityX: number, localCityZ: number) {
    const ch = this.chunks.get(this.chunkKey(cx, cz));
    if (!ch) return;
    const wx0 = cx * CHUNK_SIZE;
    const wz0 = cz * CHUNK_SIZE;
    const cityY = 15;

    // 1. Level chunk foundation + Concrete Avenues & Sidewalks
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        // Fill base under cityY-1 if lower than cityY
        for (let y = 1; y < cityY - 1; y++) {
          if (this.getChunkBlock(ch, lx, y, lz) === BlockId.Air || this.getChunkBlock(ch, lx, y, lz) === BlockId.Water) {
            this.setChunkBlock(ch, lx, y, lz, BlockId.Stone);
          }
        }
        // Clear anything above cityY-1 (trees, hills, flowers)
        for (let y = cityY; y < Math.min(WORLD_Y, cityY + 32); y++) {
          this.setChunkBlock(ch, lx, y, lz, BlockId.Air);
        }

        const onRoad = lx <= 1 || lx >= 14 || lz <= 1 || lz >= 14;
        const onSidewalk = !onRoad && (lx === 2 || lx === 13 || lz === 2 || lz === 13);
        this.setChunkBlock(
          ch,
          lx,
          cityY - 1,
          lz,
          onRoad ? BlockId.RoadConcrete : onSidewalk ? BlockId.ConcreteLightGray : BlockId.ConcreteGray
        );
      }
    }

    // 2. Corner Street Lamps
    for (const lx of [2, 13]) {
      for (const lz of [2, 13]) {
        this.setChunkBlock(ch, lx, cityY, lz, BlockId.Fence);
        this.setChunkBlock(ch, lx, cityY + 1, lz, BlockId.Fence);
        this.setChunkBlock(ch, lx, cityY + 2, lz, BlockId.TorchBlock);
      }
    }

    const r = hash2D(cx, cz, this.seed + 9091);

    // 3. Urban Park chunks (~12% of city blocks) with trees & colored flowers!
    if (r < 0.12) {
      for (let lx = 3; lx <= 12; lx++) {
        for (let lz = 3; lz <= 12; lz++) {
          this.setChunkBlock(ch, lx, cityY - 1, lz, BlockId.Grass);
          const fr = hash2D(wx0 + lx, wz0 + lz, this.seed + 515);
          if (fr < 0.12) {
            const fIdx = Math.floor(fr * 1000) % FLOWER_BLOCKS.length;
            this.setChunkBlock(ch, lx, cityY, lz, FLOWER_BLOCKS[fIdx]);
          }
        }
      }
      this.stampBiomeTree(ch, 5, cityY, 5, 'oak');
      this.stampBiomeTree(ch, 10, cityY, 10, 'apple');
      if (r < 0.06) {
        this.spawnHook?.onNaturalNpc('aldeano_ciudadano', wx0 + 8, cityY, wz0 + 8);
      }
      return;
    }

    // 4. Pick building typology by Urban District (Downtown Core / Mid Commercial-Civic / Outer Residential-Industrial)
    const distFromCenter = Math.hypot(localCityX - 11.5, localCityZ - 11.5);
    const downtownPool: StructureId[] = [
      'rascacielos_escalonado',
      'torre_vidrio',
      'edificio_puente',
      'torre_en_l',
      'oficinas_azotea',
      'edificio_ciudad_azul',
    ];
    const commercialPool: StructureId[] = [
      'centro_comercial',
      'hospital',
      'estacion_policia',
      'supermercado',
      'edificio_ciudad_blanco',
      'torre_apartamentos',
      'oficinas_azotea',
    ];
    const outerPool: StructureId[] = [
      'torre_apartamentos',
      'edificio_ciudad_terr',
      'fabrica_chimeneas',
      'bodega_industrial',
      'gasolinera',
      'casa_comun',
    ];

    const pool = distFromCenter < 5.5 ? downtownPool : distFromCenter < 10 ? commercialPool : outerPool;
    const pick = pool[Math.floor(r * 997) % pool.length];
    const rot = (Math.floor(hash2D(cx + 3, cz - 5, this.seed + 303) * 4) % 4) as 0 | 1 | 2 | 3;

    // Stamp building inside chunk boundaries (lx=3..12, lz=3..12 -> clipped safely to plot so avenues stay open!)
    const res = stampStructure(
      pick,
      wx0 + 8,
      cityY,
      wz0 + 8,
      (x, y, z, b) => {
        const lx = x - wx0;
        const lz = z - wz0;
        if (lx >= 3 && lx <= 12 && lz >= 3 && lz <= 12 && y >= 1 && y < WORLD_Y) {
          this.setChunkBlock(ch, lx, y, lz, b);
        }
      },
      this.seed + cx * 37 + cz * 19,
      rot
    );

    // Filter furniture/npcs to stay inside the chunk plot
    res.furnitureToAdd = res.furnitureToAdd.filter(
      (f) => f.x >= wx0 + 3 && f.x <= wx0 + 13 && f.z >= wz0 + 3 && f.z <= wz0 + 13
    );
    this.dispatchSpawnResult(res);

    // Populate megacity avenues with citizens & guards sporadically (keeps entity count balanced)
    if (r > 0.78) {
      const npcType: NpcId = r > 0.92 ? 'militar_moderno' : r > 0.85 ? 'aldeano_bibliotecario' : 'aldeano_ciudadano';
      this.spawnHook?.onNaturalNpc(npcType, wx0 + 2.5, cityY, wz0 + 8.5);
    }
  }

  private dispatchSpawnResult(res: ReturnType<typeof stampStructure>) {
    if (!this.spawnHook) return;
    for (const f of res.furnitureToAdd) this.spawnHook.onNaturalFurniture(f.type, f.x, f.y, f.z, f.rotY);
    for (const vd of res.vaultDoorsToAdd) this.spawnHook.onNaturalVaultDoor(vd.vaultNumber, vd.x, vd.y, vd.z, vd.rotY);
    for (const a of res.animalsToAdd) this.spawnHook.onNaturalAnimal(a.type, a.x, a.y, a.z);
    for (const n of res.npcsToAdd) this.spawnHook.onNaturalNpc(n.type, n.x, n.y, n.z);
    if (res.siloMissilesToAdd && this.spawnHook.onNaturalSiloMissile) {
      for (const sm of res.siloMissilesToAdd) {
        this.spawnHook.onNaturalSiloMissile(sm.x, sm.y, sm.z);
      }
    }
    if (res.chestsLoot && this.spawnHook.onNaturalChestLoot) {
      for (const cl of res.chestsLoot) {
        this.spawnHook.onNaturalChestLoot(cl.x, cl.y, cl.z, cl.entries);
      }
    }
    if (res.vaultBox && this.spawnHook.onNaturalVaultBox) {
      this.spawnHook.onNaturalVaultBox(res.vaultBox);
    }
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

  private enqueueLiquidFlow(x: number, y: number, z: number, blockId: BlockId, level: number) {
    const props = LIQUID_PROPS[blockId];
    if (!props) return;
    if (this.liquidQueue.length > 600) return; // mobile safety cap
    const key = `${x},${y},${z}`;
    if (this.liquidQueuedKeys.has(key)) return;
    this.liquidQueuedKeys.add(key);
    this.liquidQueue.push({ x, y, z, blockId, level, delay: props.tickDelay });
  }

  private wakeAdjacentLiquids(x: number, y: number, z: number) {
    const dirs = [
      [0, 1, 0],
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    for (const [dx, dy, dz] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      const nb = this.getBlock(nx, ny, nz);
      if (BLOCK_CATALOG[nb]?.liquid) {
        const nKey = `${nx},${ny},${nz}`;
        const lv = this.liquidLevels.get(nKey) ?? 0;
        this.enqueueLiquidFlow(nx, ny, nz, nb, lv);
      }
    }
  }

  /**
   * Tick-queued natural liquid flow simulation (gravity + viscosity-based horizontal spread).
   * Processes a bounded number of updates per frame for 60 FPS on Android.
   */
  public updateLiquidFlow(dt: number, maxUpdatesPerFrame = 16) {
    if (this.liquidQueue.length === 0) return;
    let processed = 0;
    let changed = false;

    for (let i = 0; i < this.liquidQueue.length && processed < maxUpdatesPerFrame; ) {
      const task = this.liquidQueue[i];
      task.delay -= dt;
      if (task.delay > 0) {
        i++;
        continue;
      }

      // Pop task
      this.liquidQueue.splice(i, 1);
      this.liquidQueuedKeys.delete(`${task.x},${task.y},${task.z}`);
      processed++;

      const cur = this.getBlock(task.x, task.y, task.z);
      if (cur !== task.blockId) continue;

      const props = LIQUID_PROPS[task.blockId];
      if (!props) continue;

      // 1. Flow straight down by gravity if Air/Flower below!
      const belowY = task.y - 1;
      if (belowY >= 1) {
        const below = this.getBlock(task.x, belowY, task.z);
        if (below === BlockId.Air || below === BlockId.FlowerRed) {
          const bKey = `${task.x},${belowY},${task.z}`;
          this.liquidLevels.set(bKey, 1);
          this.setBlock(task.x, belowY, task.z, task.blockId, true, false);
          this.enqueueLiquidFlow(task.x, belowY, task.z, task.blockId, 1);
          changed = true;
          continue; // gravity takes priority over horizontal spread
        }
        if (below === task.blockId) {
          // Falling stream continues downward; don't over-spread in midair
          continue;
        }
      }

      // 2. Spread horizontally over solid ground with decreasing height level (4..7 blocks by viscosity)
      const nextLevel = task.level + 1;
      if (nextLevel > props.maxSpread) continue;

      const horiz = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const [dx, dz] of horiz) {
        const nx = task.x + dx;
        const nz = task.z + dz;
        const nb = this.getBlock(nx, task.y, nz);
        const nKey = `${nx},${task.y},${nz}`;
        if (nb === BlockId.Air || nb === BlockId.FlowerRed) {
          this.liquidLevels.set(nKey, nextLevel);
          this.setBlock(nx, task.y, nz, task.blockId, true, false);
          this.enqueueLiquidFlow(nx, task.y, nz, task.blockId, nextLevel);
          // Radioactive liquid subtly yellows grass directly beneath
          if (task.blockId === BlockId.RadioactiveLiquid && this.getBlock(nx, task.y - 1, nz) === BlockId.Grass) {
            this.setBlock(nx, task.y - 1, nz, BlockId.IrradiatedGrass, true, false);
          }
          changed = true;
        } else if (nb === task.blockId) {
          const existingLv = this.liquidLevels.get(nKey) ?? 0;
          if (existingLv > nextLevel) {
            this.liquidLevels.set(nKey, nextLevel);
            this.enqueueLiquidFlow(nx, task.y, nz, task.blockId, nextLevel);
            changed = true;
          }
        }
      }
    }

    if (changed) {
      this.flushDirtyChunks(3);
    }
  }

  /**
   * 3-Ring Nuclear Physics (2.1.0 — 80-block Radiation, 100-block Shockwave, Progressive Chunk Batches):
   * - Immediately carves the central crater (r1)
   * - Queues all chunks within r3 (100 blocks) sorted by distance to process 1-2 chunks/frame
   *   in sync with the expanding dust cloud — NEVER freezes mobile/browser!
   */
  public applyNuclear3Rings(cx: number, cy: number, cz: number, r1: number, r2: number, r3: number) {
    // 1. Immediate inner crater (fast: ~13x13x10 blocks)
    const cMinX = Math.floor(cx - r1);
    const cMaxX = Math.ceil(cx + r1);
    const cMinY = Math.max(1, Math.floor(cy - r1 * 0.85));
    const cMaxY = Math.min(WORLD_Y - 1, Math.ceil(cy + r1 * 0.9));
    const cMinZ = Math.floor(cz - r1);
    const cMaxZ = Math.ceil(cz + r1);
    for (let x = cMinX; x <= cMaxX; x++) {
      for (let z = cMinZ; z <= cMaxZ; z++) {
        for (let y = cMinY; y <= cMaxY; y++) {
          if (this.spawnHook?.isBlockProtected?.(x, y, z)) continue;
          const b = this.getBlock(x, y, z);
          if (b === BlockId.Air || b === BlockId.Water || BLOCK_CATALOG[b]?.blocksShockwave) continue;
          const dist3D = Math.hypot(x - cx, (y - cy) * 1.15, z - cz);
          if (dist3D <= r1) {
            this.setBlock(x, y, z, BlockId.Air, true, false);
          }
        }
      }
    }
    this.flushDirtyChunks(4);

    // 2. Record history so any chunks loaded later within 100 blocks also show radiation/damage
    this.nuclearHistory.push({ cx, cy, cz, r1, r2, r3 });
    if (this.nuclearHistory.length > 6) this.nuclearHistory.shift();

    // 3. Build distance-sorted chunk queue for progressive per-frame shockwave/radiation updates
    const minCx = Math.floor((cx - r3) / CHUNK_SIZE);
    const maxCx = Math.floor((cx + r3) / CHUNK_SIZE);
    const minCz = Math.floor((cz - r3) / CHUNK_SIZE);
    const maxCz = Math.floor((cz + r3) / CHUNK_SIZE);
    const chunkQueue: Array<{ cx: number; cz: number; dist: number }> = [];

    for (let chX = minCx; chX <= maxCx; chX++) {
      for (let chZ = minCz; chZ <= maxCz; chZ++) {
        const key = this.chunkKey(chX, chZ);
        if (!this.chunks.has(key)) continue;
        const dist = Math.hypot(chX * CHUNK_SIZE + 8 - cx, chZ * CHUNK_SIZE + 8 - cz);
        if (dist <= r3 + CHUNK_SIZE) {
          chunkQueue.push({ cx: chX, cz: chZ, dist });
        }
      }
    }
    chunkQueue.sort((a, b) => a.dist - b.dist);

    this.activeNuclearWaves.push({
      cx,
      cy,
      cz,
      r1,
      r2,
      r3,
      currentRadius: r1 + 8,
      expandSpeed: 42, // sweeps 200 blocks smoothly alongside the 10s voxel shockwave front
      chunkQueue,
    });
  }

  /**
   * Processes 1-2 chunks per frame for active nuclear shockwaves/radiation waves.
   */
  public updateNuclearWaves(dt: number, maxChunksPerFrame = 2) {
    if (this.activeNuclearWaves.length === 0) return;
    let processedChunks = 0;

    for (let i = this.activeNuclearWaves.length - 1; i >= 0; i--) {
      const wave = this.activeNuclearWaves[i];
      wave.currentRadius = Math.min(wave.r3 + CHUNK_SIZE, wave.currentRadius + wave.expandSpeed * dt);

      while (
        wave.chunkQueue.length > 0 &&
        processedChunks < maxChunksPerFrame &&
        wave.chunkQueue[0].dist <= wave.currentRadius
      ) {
        const item = wave.chunkQueue.shift()!;
        const ch = this.chunks.get(this.chunkKey(item.cx, item.cz));
        if (ch) {
          this.applyNuclearToChunk(ch, wave.cx, wave.cy, wave.cz, wave.r1, wave.r2, wave.r3);
          this.buildChunkMesh(ch);
          ch.dirty = false;
          processedChunks++;
        }
      }

      if (wave.chunkQueue.length === 0) {
        this.activeNuclearWaves.splice(i, 1);
      }
    }
  }

  private applyNuclearToChunk(
    ch: ChunkData,
    cx: number,
    cy: number,
    cz: number,
    r1: number,
    r2: number,
    r3: number
  ) {
    const wx0 = ch.cx * CHUNK_SIZE;
    const wz0 = ch.cz * CHUNK_SIZE;
    let modified = false;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = wx0 + lx;
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wz = wz0 + lz;
        const horizDist = Math.hypot(wx - cx, wz - cz);
        if (horizDist > r3) continue;

        const proximity = Math.max(0, 1 - horizDist / r3); // 1 near blast, 0 at 100 blocks

        for (let s = 0; s < NUM_SECTIONS; s++) {
          const sec = ch.sections[s];
          if (!sec) continue;
          const baseY = s << 4;
          const maxLy = Math.min(SECTION_SIZE - 1, WORLD_Y - 1 - baseY);
          for (let ly = 0; ly <= maxLy; ly++) {
            const y = baseY + ly;
            if (y < 1) continue;
            const sIdx = this.sectionIdx(lx, ly, lz);
            const b = sec[sIdx] as BlockId;
            if (b === BlockId.Air || b === BlockId.Water) continue;
            const meta = BLOCK_CATALOG[b];
            if (meta?.blocksShockwave) continue; // Fallout Iron/Lead Vault blocks are 100% immune!
            if (this.spawnHook?.isBlockProtected?.(wx, y, wz)) continue; // Inside sealed Vault: 100% IMMUNE!

            const dist3D = Math.hypot(wx - cx, (y - cy) * 1.15, wz - cz);

            if (dist3D <= r1) {
              sec[sIdx] = BlockId.Air;
              this.recordModification(wx, y, wz, BlockId.Air);
              modified = true;
              continue;
            }

            if (horizDist <= r2) {
              if (meta?.isLeaf || meta?.isCrop || isFlowerBlock(b)) {
                sec[sIdx] = BlockId.Air;
                this.recordModification(wx, y, wz, BlockId.Air);
                modified = true;
                continue;
              }
              if (b === BlockId.Grass) {
                sec[sIdx] = BlockId.IrradiatedGrass;
                this.recordModification(wx, y, wz, BlockId.IrradiatedGrass);
                modified = true;
                continue;
              }
            }

            if (b === BlockId.Glass) {
              sec[sIdx] = BlockId.Air;
              this.recordModification(wx, y, wz, BlockId.Air);
              modified = true;
            } else if (BUILDING_DESTRUCTIBLE_BLOCKS.has(b)) {
              // Krassman 3.0.0: Stronger blast damage to buildings (triggers structural collapse!)
              const destroyChance = 0.36 + proximity * 0.44;
              if (hash3D(wx, y, wz, 41) < destroyChance) {
                sec[sIdx] = BlockId.Air;
                this.recordModification(wx, y, wz, BlockId.Air);
                modified = true;
              }
            } else if (horizDist > r2 && meta?.isLeaf && hash3D(wx, y, wz, 99) > 0.4) {
              sec[sIdx] = BlockId.Air;
              this.recordModification(wx, y, wz, BlockId.Air);
              modified = true;
            }
          }
        }
      }
    }

    if (modified) {
      this.recomputeChunkHeightMap(ch);
      ch.dirty = true;
      this.spawnHook?.onNuclearChunkDamaged?.(wx0 + 8, Math.max(12, Math.floor(cy)), wz0 + 8);
    }
  }

  public carveSimpleCrater(cx: number, cy: number, cz: number, radius: number) {
    const r2 = radius * radius;
    for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
      for (let y = Math.max(1, Math.floor(cy - radius)); y <= Math.min(WORLD_Y - 1, Math.ceil(cy + radius)); y++) {
        for (let z = Math.floor(cz - radius); z <= Math.ceil(cz + radius); z++) {
          if ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 <= r2) {
            if (this.spawnHook?.isBlockProtected?.(x, y, z)) continue;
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

    // Sparse vertical sub-chunk traversal: skips empty air sections up to Y=300 for 60 FPS!
    for (let s = 0; s < NUM_SECTIONS; s++) {
      const sec = ch.sections[s];
      if (!sec) continue;
      const baseY = s << 4;
      const maxLy = Math.min(SECTION_SIZE - 1, WORLD_Y - 1 - baseY);
      for (let ly = 0; ly <= maxLy; ly++) {
        const y = baseY + ly;
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
          for (let lx = 0; lx < CHUNK_SIZE; lx++) {
            const block = sec[this.sectionIdx(lx, ly, lz)] as BlockId;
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
            let yOffset = 0;
            if (meta?.liquid) {
              const lv = this.liquidLevels.get(`${wx},${y},${wz}`) ?? 0;
              yOffset = -Math.min(0.82, 0.08 + lv * 0.11);
            }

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
