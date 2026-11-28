import * as THREE from 'three';
import { BlockId, FurnitureId, NpcId } from '../types';
import { BLOCK_CATALOG } from '../data/catalog';
import { ATLAS_COLS, ATLAS_ROWS, getTileForFace } from '../engine/textures';
import { fbm2D, hash2D, hash3D } from './noise';
import { stampStructure } from './structures';

export const CHUNK_SIZE = 16;
export const WORLD_Y = 36;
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
  onNaturalVaultDoor: (x: number, y: number, z: number, rotY: number) => void;
  onNaturalNpc: (type: NpcId, x: number, y: number, z: number) => void;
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
    corners: [
      [0, 1, 1, 0, 1],
      [1, 1, 1, 1, 1],
      [1, 1, 0, 1, 0],
      [0, 1, 0, 0, 0],
    ],
  },
  {
    dir: [0, -1, 0],
    faceType: 'bottom',
    shade: 0.58,
    corners: [
      [0, 0, 0, 0, 1],
      [1, 0, 0, 1, 1],
      [1, 0, 1, 1, 0],
      [0, 0, 1, 0, 0],
    ],
  },
  {
    dir: [1, 0, 0],
    faceType: 'side',
    shade: 0.74,
    corners: [
      [1, 0, 1, 0, 0],
      [1, 0, 0, 1, 0],
      [1, 1, 0, 1, 1],
      [1, 1, 1, 0, 1],
    ],
  },
  {
    dir: [-1, 0, 0],
    faceType: 'side',
    shade: 0.74,
    corners: [
      [0, 0, 0, 0, 0],
      [0, 0, 1, 1, 0],
      [0, 1, 1, 1, 1],
      [0, 1, 0, 0, 1],
    ],
  },
  {
    dir: [0, 0, 1],
    faceType: 'side',
    shade: 0.86,
    corners: [
      [0, 0, 1, 0, 0],
      [1, 0, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 0, 1],
    ],
  },
  {
    dir: [0, 0, -1],
    faceType: 'side',
    shade: 0.86,
    corners: [
      [1, 0, 0, 0, 0],
      [0, 0, 0, 1, 0],
      [0, 1, 0, 1, 1],
      [1, 1, 0, 0, 1],
    ],
  },
];

export interface VoxelHit {
  blockPos: THREE.Vector3;
  placePos: THREE.Vector3;
  blockId: BlockId;
}

export class InfiniteVoxelWorld {
  public readonly group = new THREE.Group();
  public seed = 1012026;
  private chunks = new Map<string, ChunkData>();
  private spawnedStructureChunks = new Set<string>();
  public readonly modifiedBlocks = new Map<string, BlockId>();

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

  /**
   * Deterministic biome + height at any world (x, z) coordinate!
   */
  public sampleColumn(wx: number, wz: number): { biome: BiomeType; height: number } {
    // Guarantee pleasant green meadow + clean ocean nearby at spawn (0, 0)
    const distOrigin = Math.hypot(wx, wz);
    const continent = fbm2D(wx * 0.014, wz * 0.014, this.seed, 3);
    const temp = fbm2D(wx * 0.009 + 100, wz * 0.009 - 50, this.seed + 31, 2);
    const moisture = fbm2D(wx * 0.011 - 80, wz * 0.011 + 120, this.seed + 73, 2);
    const detail = fbm2D(wx * 0.055, wz * 0.055, this.seed + 19, 2);

    // Near spawn: x < 24 is green pradera, x >= 28 opens into a clean ocean with islands!
    if (distOrigin < 42 && wx > 26) {
      const t = Math.min(1, (wx - 26) / 8);
      return { biome: 'oceano', height: Math.round(14 - t * 6) };
    }
    if (distOrigin < 22) {
      return { biome: 'pradera', height: 14 };
    }

    if (continent < 0.39) {
      // Wide clean ocean with occasional sandy/green islands!
      if (continent > 0.34 && detail > 0.62) {
        return { biome: 'isla', height: Math.round(13 + detail * 2.5) };
      }
      return { biome: 'oceano', height: Math.round(6 + continent * 10) };
    }

    let biome: BiomeType = 'pradera';
    if (temp < 0.34) biome = 'tundra';
    else if (temp > 0.66 && moisture < 0.5) biome = 'desierto';
    else if (moisture > 0.56) biome = 'bosque';

    const baseH = 13 + (continent - 0.39) * 14 + (detail - 0.5) * 4;
    return { biome, height: Math.max(WATER_LEVEL + 1, Math.min(WORLD_Y - 10, Math.round(baseH))) };
  }

  public getBiomeAt(wx: number, wz: number): BiomeType {
    return this.sampleColumn(Math.floor(wx), Math.floor(wz)).biome;
  }

  public getBlock(x: number, y: number, z: number): BlockId {
    const iy = Math.floor(y);
    if (iy < 0 || iy >= WORLD_Y) return BlockId.Air;
    const ix = Math.floor(x);
    const iz = Math.floor(z);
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
      if (b !== BlockId.Air && b !== BlockId.Leaves && b !== BlockId.FlowerRed) {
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

    if (record) this.modifiedBlocks.set(`${ix},${iy},${iz}`, id);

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

  /**
   * Infinite streaming: loads nearby chunks (throttled to prevent stutter) & disposes distant chunks!
   */
  public updateAround(px: number, pz: number, radius: number, maxNewPerFrame = 2) {
    const centerCx = Math.floor(px / CHUNK_SIZE);
    const centerCz = Math.floor(pz / CHUNK_SIZE);

    // 1. Unload & dispose distant chunks
    const unloadDist = radius + 2;
    for (const [key, ch] of this.chunks.entries()) {
      if (Math.abs(ch.cx - centerCx) > unloadDist || Math.abs(ch.cz - centerCz) > unloadDist) {
        this.disposeChunkMeshes(ch);
        this.chunks.delete(key);
      }
    }

    // 2. Load closest missing chunks first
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
          if (y === 0) {
            b = BlockId.Stone;
          } else if (y < height - 2) {
            // Underground veins of ALL 7 mandatory minerals!
            b = this.pickUndergroundBlock(wx, y, wz);
          } else if (y < height) {
            b = biome === 'desierto' || biome === 'oceano' || biome === 'isla' ? BlockId.Sand : BlockId.Dirt;
          } else {
            if (biome === 'desierto' || biome === 'isla') b = BlockId.Sand;
            else if (biome === 'tundra') b = hash2D(wx, wz, this.seed + 55) > 0.72 ? BlockId.Ice : BlockId.Snow;
            else if (biome === 'oceano') b = BlockId.Sand;
            else b = BlockId.Grass;
          }
          blocks[this.localIdx(lx, y, lz)] = b;
        }

        // Fill clean ocean water up to WATER_LEVEL
        if (height < WATER_LEVEL) {
          for (let y = height + 1; y <= WATER_LEVEL; y++) {
            blocks[this.localIdx(lx, y, lz)] = BlockId.Water;
          }
        }

        // Surface flora (flowers & oak trees on pradera/bosque)
        if (height > WATER_LEVEL && (biome === 'pradera' || biome === 'bosque')) {
          const r = hash2D(wx, wz, this.seed + 911);
          const treeChance = biome === 'bosque' ? 0.965 : 0.988;
          if (r > treeChance && lx >= 2 && lx <= 13 && lz >= 2 && lz <= 13 && Math.hypot(wx, wz) > 9) {
            this.stampTreeLocal(blocks, lx, height + 1, lz);
          } else if (biome === 'pradera' && r < 0.045 && height + 1 < WORLD_Y) {
            blocks[this.localIdx(lx, height + 1, lz)] = BlockId.FlowerRed;
          }
        }
      }
    }

    const ch: ChunkData = { cx, cz, blocks, opaque: null, transparent: null, emissive: null, dirty: true };
    this.chunks.set(this.chunkKey(cx, cz), ch);

    // Natural structures: Villages, Oil Stations, Finished/Abandoned Shelters (deterministic per chunk!)
    this.maybeGenerateNaturalStructure(cx, cz);

    // Re-apply any saved/modified blocks inside this chunk
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = wx0 + lx;
        const wz = wz0 + lz;
        for (let y = 1; y < WORLD_Y; y++) {
          const mod = this.modifiedBlocks.get(`${wx},${y},${wz}`);
          if (mod !== undefined) {
            ch.blocks[this.localIdx(lx, y, lz)] = mod;
          }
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

  private stampTreeLocal(blocks: Uint8Array, lx: number, y0: number, lz: number) {
    const h = 4;
    for (let i = 0; i < h; i++) {
      if (y0 + i < WORLD_Y) blocks[this.localIdx(lx, y0 + i, lz)] = BlockId.Wood;
    }
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        for (let dy = h - 1; dy <= h + 1; dy++) {
          if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          if (dy === h + 1 && (Math.abs(dx) > 1 || Math.abs(dz) > 1)) continue;
          const nx = lx + dx;
          const ny = y0 + dy;
          const nz = lz + dz;
          if (nx >= 0 && nx < CHUNK_SIZE && nz >= 0 && nz < CHUNK_SIZE && ny < WORLD_Y) {
            const idx = this.localIdx(nx, ny, nz);
            if (blocks[idx] === BlockId.Air) blocks[idx] = BlockId.Leaves;
          }
        }
      }
    }
  }

  private maybeGenerateNaturalStructure(cx: number, cz: number) {
    const key = this.chunkKey(cx, cz);
    if (this.spawnedStructureChunks.has(key)) return;
    if (cx === 0 && cz === 0) return; // keep exact spawn clear

    const wx = cx * CHUNK_SIZE + 8;
    const wz = cz * CHUNK_SIZE + 8;
    const { biome, height } = this.sampleColumn(wx, wz);
    if (biome === 'oceano' || height <= WATER_LEVEL + 1) return;

    const r = hash2D(cx, cz, this.seed + 8888);
    // Guarantee a friendly village right near spawn at chunk (-1, 0) and a Vault Shelter at (0, -1)!
    let structId: 'casa_comun' | 'estacion_petrolifera' | 'refugio_terminado' | 'refugio_abandonado' | null = null;
    if (cx === -1 && cz === 0) structId = 'casa_comun';
    else if (cx === 0 && cz === -1) structId = 'refugio_terminado';
    else if (r > 0.93) structId = 'estacion_petrolifera';
    else if (r > 0.86) structId = 'casa_comun';
    else if (r > 0.82) structId = 'refugio_abandonado';
    else if (r > 0.79) structId = 'refugio_terminado';

    if (!structId) return;
    this.spawnedStructureChunks.add(key);

    const res = stampStructure(structId, wx, height + 1, wz, (x, y, z, b) => {
      this.setBlock(x, y, z, b, false, false);
    });

    if (this.spawnHook) {
      for (const f of res.furnitureToAdd) this.spawnHook.onNaturalFurniture(f.type, f.x, f.y, f.z, f.rotY);
      for (const vd of res.vaultDoorsToAdd) this.spawnHook.onNaturalVaultDoor(vd.x, vd.y, vd.z, vd.rotY);
      if (structId === 'casa_comun') {
        this.spawnHook.onNaturalNpc('aldeano_herrero', wx + 4, height + 1, wz + 4);
        this.spawnHook.onNaturalNpc('aldeano_granjero', wx - 4, height + 1, wz + 4);
      } else if (structId === 'refugio_terminado') {
        this.spawnHook.onNaturalNpc('militar_moderno', wx + 2, height + 1, wz + 7);
      }
    }
  }

  public carveCrater(cx: number, cy: number, cz: number, radius: number): number {
    let destroyed = 0;
    const r2 = radius * radius;
    const minX = Math.floor(cx - radius);
    const maxX = Math.ceil(cx + radius);
    const minY = Math.max(1, Math.floor(cy - radius * 0.7));
    const maxY = Math.min(WORLD_Y - 1, Math.ceil(cy + radius));
    const minZ = Math.floor(cz - radius);
    const maxZ = Math.ceil(cz + radius);

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          const dx = x - cx;
          const dy = (y - cy) * 1.15;
          const dz = z - cz;
          if (dx * dx + dy * dy + dz * dz <= r2) {
            const b = this.getBlock(x, y, z);
            if (b !== BlockId.Air && b !== BlockId.Water) {
              this.setBlock(x, y, z, BlockId.Air, true, false);
              destroyed++;
            }
          }
        }
      }
    }
    this.flushDirtyChunks();
    return destroyed;
  }

  private disposeChunkMeshes(ch: ChunkData) {
    if (ch.opaque) {
      this.group.remove(ch.opaque);
      ch.opaque.geometry.dispose();
      ch.opaque = null;
    }
    if (ch.transparent) {
      this.group.remove(ch.transparent);
      ch.transparent.geometry.dispose();
      ch.transparent = null;
    }
    if (ch.emissive) {
      this.group.remove(ch.emissive);
      ch.emissive.geometry.dispose();
      ch.emissive = null;
    }
  }

  private buildChunkMesh(ch: ChunkData) {
    this.disposeChunkMeshes(ch);

    const opPos: number[] = [];
    const opUv: number[] = [];
    const opCol: number[] = [];
    const opIdx: number[] = [];

    const trPos: number[] = [];
    const trUv: number[] = [];
    const trCol: number[] = [];
    const trIdx: number[] = [];

    const emPos: number[] = [];
    const emUv: number[] = [];
    const emCol: number[] = [];
    const emIdx: number[] = [];

    const wx0 = ch.cx * CHUNK_SIZE;
    const wz0 = ch.cz * CHUNK_SIZE;
    const du = 1 / ATLAS_COLS;
    const dv = 1 / ATLAS_ROWS;
    const eps = 0.0015;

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
              if (meta?.liquid && !nTrans) continue; // zero liquid Z-fighting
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
              const s = isEmissive ? 1.0 : face.shade;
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

  public raycast(origin: THREE.Vector3, direction: THREE.Vector3, maxDist = 8.5): VoxelHit | null {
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
        if (b !== BlockId.Air && !BLOCK_CATALOG[b]?.liquid) {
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
