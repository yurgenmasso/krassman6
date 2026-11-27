import * as THREE from 'three';
import { BlockId } from '../types';
import { BLOCK_CATALOG } from '../data/eras';
import { ATLAS_COLS, ATLAS_ROWS, getTileForFace } from './textures';

export const CHUNK_SIZE = 16;
export const CHUNKS_X = 6; // 96 blocks wide (X: Blue Base -> River -> Red Base)
export const CHUNKS_Z = 4; // 64 blocks deep
export const WORLD_X = CHUNK_SIZE * CHUNKS_X;
export const WORLD_Y = 28;
export const WORLD_Z = CHUNK_SIZE * CHUNKS_Z;
export const WATER_LEVEL = 5;

export const BLUE_BASE_POS = new THREE.Vector3(16, 6, 32);
export const RED_BASE_POS = new THREE.Vector3(80, 6, 32);

interface ChunkMeshes {
  opaque: THREE.Mesh | null;
  transparent: THREE.Mesh | null;
}

const FACES: Array<{
  dir: [number, number, number];
  faceType: 'top' | 'bottom' | 'side';
  shade: number;
  corners: Array<[number, number, number, number, number]>; // x, y, z, u, v
}> = [
  {
    // +Y top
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
    // -Y bottom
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
    // +X east
    dir: [1, 0, 0],
    faceType: 'side',
    shade: 0.78,
    corners: [
      [1, 0, 1, 0, 0],
      [1, 0, 0, 1, 0],
      [1, 1, 0, 1, 1],
      [1, 1, 1, 0, 1],
    ],
  },
  {
    // -X west
    dir: [-1, 0, 0],
    faceType: 'side',
    shade: 0.78,
    corners: [
      [0, 0, 0, 0, 0],
      [0, 0, 1, 1, 0],
      [0, 1, 1, 1, 1],
      [0, 1, 0, 0, 1],
    ],
  },
  {
    // +Z south
    dir: [0, 0, 1],
    faceType: 'side',
    shade: 0.88,
    corners: [
      [0, 0, 1, 0, 0],
      [1, 0, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 0, 1],
    ],
  },
  {
    // -Z north
    dir: [0, 0, -1],
    faceType: 'side',
    shade: 0.88,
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

export class VoxelWorld {
  public readonly data = new Uint8Array(WORLD_X * WORLD_Y * WORLD_Z);
  public readonly group = new THREE.Group();
  private chunks = new Map<string, ChunkMeshes>();
  private dirtyChunks = new Set<string>();
  public readonly modifiedBlocks = new Map<string, BlockId>();

  constructor(
    private opaqueMaterial: THREE.MeshLambertMaterial,
    private transparentMaterial: THREE.MeshLambertMaterial
  ) {
    this.generateBaseTerrain();
    this.rebuildAllChunks();
  }

  private index(x: number, y: number, z: number): number {
    return (y * WORLD_Z + z) * WORLD_X + x;
  }

  public inBounds(x: number, y: number, z: number): boolean {
    return x >= 0 && x < WORLD_X && y >= 0 && y < WORLD_Y && z >= 0 && z < WORLD_Z;
  }

  public getBlock(x: number, y: number, z: number): BlockId {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    if (!this.inBounds(ix, iy, iz)) return BlockId.Air;
    return this.data[this.index(ix, iy, iz)] as BlockId;
  }

  public isSolid(x: number, y: number, z: number): boolean {
    const b = this.getBlock(x, y, z);
    return b !== BlockId.Air && b !== BlockId.Water;
  }

  public isWater(x: number, y: number, z: number): boolean {
    return this.getBlock(x, y, z) === BlockId.Water;
  }

  public getSurfaceY(x: number, z: number): number {
    const ix = Math.max(0, Math.min(WORLD_X - 1, Math.floor(x)));
    const iz = Math.max(0, Math.min(WORLD_Z - 1, Math.floor(z)));
    for (let y = WORLD_Y - 1; y >= 1; y--) {
      const b = this.getBlock(ix, y, iz);
      if (b !== BlockId.Air && b !== BlockId.Leaves) {
        return y + 1;
      }
    }
    return 1;
  }

  public setBlock(x: number, y: number, z: number, id: BlockId, recordModification = true, immediateRebuild = true) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    if (!this.inBounds(ix, iy, iz)) return;
    if (iy === 0) return; // bedrock floor protection

    const idx = this.index(ix, iy, iz);
    if (this.data[idx] === id) return;
    this.data[idx] = id;

    if (recordModification) {
      this.modifiedBlocks.set(`${ix},${iy},${iz}`, id);
    }

    const cx = Math.floor(ix / CHUNK_SIZE);
    const cz = Math.floor(iz / CHUNK_SIZE);
    this.markChunkDirty(cx, cz);
    if (ix % CHUNK_SIZE === 0 && cx > 0) this.markChunkDirty(cx - 1, cz);
    if (ix % CHUNK_SIZE === CHUNK_SIZE - 1 && cx < CHUNKS_X - 1) this.markChunkDirty(cx + 1, cz);
    if (iz % CHUNK_SIZE === 0 && cz > 0) this.markChunkDirty(cx, cz - 1);
    if (iz % CHUNK_SIZE === CHUNK_SIZE - 1 && cz < CHUNKS_Z - 1) this.markChunkDirty(cx, cz + 1);

    if (immediateRebuild) {
      this.flushDirtyChunks();
    }
  }

  private markChunkDirty(cx: number, cz: number) {
    this.dirtyChunks.add(`${cx},${cz}`);
  }

  public flushDirtyChunks() {
    if (this.dirtyChunks.size === 0) return;
    for (const key of this.dirtyChunks) {
      const [cx, cz] = key.split(',').map(Number);
      this.buildChunk(cx, cz);
    }
    this.dirtyChunks.clear();
  }

  public rebuildAllChunks() {
    for (let cx = 0; cx < CHUNKS_X; cx++) {
      for (let cz = 0; cz < CHUNKS_Z; cz++) {
        this.buildChunk(cx, cz);
      }
    }
    this.dirtyChunks.clear();
  }

  public resetTerrain() {
    this.data.fill(0);
    this.modifiedBlocks.clear();
    this.generateBaseTerrain();
    this.rebuildAllChunks();
  }

  public applySavedModifications(mods: Array<[number, number, number, BlockId]>) {
    for (const [x, y, z, b] of mods) {
      this.setBlock(x, y, z, b, true, false);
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
   * Carves a spherical crater (e.g. TNT or Nuclear explosion) and rebuilds affected chunks in one batch.
   */
  public carveCrater(cx: number, cy: number, cz: number, radius: number): number {
    let destroyed = 0;
    const r2 = radius * radius;
    const minX = Math.max(1, Math.floor(cx - radius));
    const maxX = Math.min(WORLD_X - 2, Math.ceil(cx + radius));
    const minY = Math.max(1, Math.floor(cy - radius * 0.75));
    const maxY = Math.min(WORLD_Y - 1, Math.ceil(cy + radius));
    const minZ = Math.max(1, Math.floor(cz - radius));
    const maxZ = Math.min(WORLD_Z - 2, Math.ceil(cz + radius));

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          const dx = x - cx;
          const dy = (y - cy) * 1.15;
          const dz = z - cz;
          if (dx * dx + dy * dy + dz * dz <= r2) {
            const b = this.getBlock(x, y, z);
            if (b !== BlockId.Air && b !== BlockId.Water && b !== BlockId.BlueCore && b !== BlockId.RedCore) {
              const target = y <= WATER_LEVEL && x >= 37 && x <= 59 ? BlockId.Water : BlockId.Air;
              this.setBlock(x, y, z, target, true, false);
              destroyed++;
            }
          }
        }
      }
    }
    this.flushDirtyChunks();
    return destroyed;
  }

  private generateBaseTerrain() {
    // Deterministic heightmap: Blue plateau (left), navigable river/sea (center), Red plateau (right)
    for (let x = 0; x < WORLD_X; x++) {
      for (let z = 0; z < WORLD_Z; z++) {
        const riverCenter = 48 + Math.sin(z * 0.09) * 3.5;
        const distRiver = Math.abs(x - riverCenter);

        let height = 5;
        if (distRiver < 6.5) {
          // Navigable river/sea channel
          height = 2;
        } else if (distRiver < 9.5) {
          // Sandy beach
          height = 5;
        } else {
          const wave = Math.sin(x * 0.12) * Math.cos(z * 0.11) * 1.6 + Math.sin((x + z) * 0.07) * 1.1;
          height = Math.round(5.6 + wave);
        }

        // Flatten Blue Base plateau
        const dBlue = Math.hypot(x - BLUE_BASE_POS.x, z - BLUE_BASE_POS.z);
        if (dBlue < 13) height = 5;

        // Flatten Red Base plateau
        const dRed = Math.hypot(x - RED_BASE_POS.x, z - RED_BASE_POS.z);
        if (dRed < 13) height = 5;

        // Fill vertical column
        for (let y = 0; y <= height; y++) {
          let b = BlockId.Stone;
          if (y === 0) b = BlockId.Stone;
          else if (y < height - 1) b = BlockId.Stone;
          else if (y === height - 1) b = distRiver < 9.5 ? BlockId.Sand : BlockId.Dirt;
          else if (y === height) b = distRiver < 9.5 ? BlockId.Sand : BlockId.Grass;
          this.data[this.index(x, y, z)] = b;
        }

        // Fill river/sea water up to WATER_LEVEL
        if (height < WATER_LEVEL) {
          for (let y = height + 1; y <= WATER_LEVEL; y++) {
            this.data[this.index(x, y, z)] = BlockId.Water;
          }
        }
      }
    }

    // Build two strategic stone bridges across the river (at z=17..20 and z=44..47)
    for (const bridgeZ of [18, 45]) {
      for (let x = 36; x <= 60; x++) {
        for (let dz = -1; dz <= 1; dz++) {
          const z = bridgeZ + dz;
          this.data[this.index(x, WATER_LEVEL + 1, z)] = BlockId.Stone;
          if (Math.abs(dz) === 1 && x % 4 === 0) {
            this.data[this.index(x, WATER_LEVEL + 2, z)] = BlockId.Wood;
          }
        }
      }
    }

    // Place decorative voxel trees & metal ore nodes outside base clearings
    const treeCoords: Array<[number, number]> = [
      [8, 10], [15, 12], [25, 9], [31, 16], [10, 52], [22, 54], [30, 48], [6, 30], [28, 28],
      [66, 12], [74, 10], [86, 14], [68, 52], [82, 54], [90, 44], [65, 36],
    ];
    for (const [tx, tz] of treeCoords) {
      const sy = this.getSurfaceY(tx, tz);
      if (this.getBlock(tx, sy - 1, tz) === BlockId.Grass) {
        this.placeTree(tx, sy, tz);
      }
    }

    // Metal / Gold ore outcrops
    const oreSpots: Array<[number, number]> = [
      [12, 20], [24, 42], [32, 34], [64, 24], [72, 46], [86, 26],
    ];
    for (const [ox, oz] of oreSpots) {
      const sy = this.getSurfaceY(ox, oz);
      for (let dx = 0; dx <= 1; dx++) {
        for (let dz = 0; dz <= 1; dz++) {
          this.data[this.index(ox + dx, sy, oz + dz)] = BlockId.GoldOre;
        }
      }
      this.data[this.index(ox, sy + 1, oz)] = BlockId.Stone;
    }

    // Starter Blue Base marker platform + small wooden hut
    this.buildBasePlatform(BLUE_BASE_POS.x, BLUE_BASE_POS.z, BlockId.BlueCore, BlockId.Planks);

    // Starter Red Base marker platform + enemy fort walls
    this.buildBasePlatform(RED_BASE_POS.x, RED_BASE_POS.z, BlockId.RedCore, BlockId.CastleStone);
  }

  private buildBasePlatform(cx: number, cz: number, coreBlock: BlockId, wallBlock: BlockId) {
    const bx = Math.floor(cx);
    const bz = Math.floor(cz);
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        this.data[this.index(bx + dx, 5, bz + dz)] = BlockId.Stone;
      }
    }
    // Central core monument
    for (let y = 6; y <= 8; y++) {
      this.data[this.index(bx, y, bz)] = coreBlock;
    }
    // Corner pillars
    for (const sx of [-3, 3]) {
      for (const sz of [-3, 3]) {
        this.data[this.index(bx + sx, 6, bz + sz)] = wallBlock;
        this.data[this.index(bx + sx, 7, bz + sz)] = wallBlock;
      }
    }
  }

  private placeTree(x: number, y: number, z: number) {
    const trunkH = 4;
    for (let i = 0; i < trunkH; i++) {
      if (this.inBounds(x, y + i, z)) {
        this.data[this.index(x, y + i, z)] = BlockId.Wood;
      }
    }
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        for (let dy = trunkH - 1; dy <= trunkH + 1; dy++) {
          if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          if (dy === trunkH + 1 && (Math.abs(dx) > 1 || Math.abs(dz) > 1)) continue;
          const lx = x + dx;
          const ly = y + dy;
          const lz = z + dz;
          if (this.inBounds(lx, ly, lz) && this.data[this.index(lx, ly, lz)] === BlockId.Air) {
            this.data[this.index(lx, ly, lz)] = BlockId.Leaves;
          }
        }
      }
    }
  }

  private buildChunk(cx: number, cz: number) {
    const key = `${cx},${cz}`;
    const existing = this.chunks.get(key);
    if (existing) {
      if (existing.opaque) {
        this.group.remove(existing.opaque);
        existing.opaque.geometry.dispose();
      }
      if (existing.transparent) {
        this.group.remove(existing.transparent);
        existing.transparent.geometry.dispose();
      }
    }

    const opPos: number[] = [];
    const opNorm: number[] = [];
    const opUv: number[] = [];
    const opCol: number[] = [];
    const opIdx: number[] = [];

    const trPos: number[] = [];
    const trNorm: number[] = [];
    const trUv: number[] = [];
    const trCol: number[] = [];
    const trIdx: number[] = [];

    const startX = cx * CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;
    const du = 1 / ATLAS_COLS;
    const dv = 1 / ATLAS_ROWS;
    const eps = 0.0015; // prevent atlas bleeding

    for (let x = startX; x < startX + CHUNK_SIZE; x++) {
      for (let y = 0; y < WORLD_Y; y++) {
        for (let z = startZ; z < startZ + CHUNK_SIZE; z++) {
          const block = this.data[this.index(x, y, z)] as BlockId;
          if (block === BlockId.Air) continue;

          const meta = BLOCK_CATALOG[block];
          const isTrans = !!meta?.transparent;

          const pos = isTrans ? trPos : opPos;
          const norm = isTrans ? trNorm : opNorm;
          const uv = isTrans ? trUv : opUv;
          const col = isTrans ? trCol : opCol;
          const idx = isTrans ? trIdx : opIdx;

          for (const face of FACES) {
            const nx = x + face.dir[0];
            const ny = y + face.dir[1];
            const nz = z + face.dir[2];

            const neighbor = this.getBlock(nx, ny, nz);
            if (neighbor !== BlockId.Air) {
              const nTrans = !!BLOCK_CATALOG[neighbor]?.transparent;
              if (!isTrans && !nTrans) continue;
              if (isTrans && neighbor === block) continue;
              // Prevent Z-fighting between water and adjacent opaque solid blocks
              if (block === BlockId.Water && !nTrans) continue;
            }

            const tile = getTileForFace(block, face.faceType);
            const tCol = tile % ATLAS_COLS;
            const tRow = Math.floor(tile / ATLAS_COLS);
            const u0 = tCol * du + eps;
            const u1 = (tCol + 1) * du - eps;
            // Canvas Y=0 is top, WebGL UV v=1 is top
            const vTop = 1 - tRow * dv - eps;
            const vBot = 1 - (tRow + 1) * dv + eps;

            const baseVert = pos.length / 3;
            const yOffset = block === BlockId.Water && face.faceType === 'top' ? -0.08 : 0;

            for (const [vx, vy, vz, cu, cv] of face.corners) {
              pos.push(x + vx, y + vy + (vy === 1 ? yOffset : 0), z + vz);
              norm.push(face.dir[0], face.dir[1], face.dir[2]);
              uv.push(cu === 0 ? u0 : u1, cv === 0 ? vBot : vTop);
              col.push(face.shade, face.shade, face.shade);
            }

            idx.push(baseVert, baseVert + 1, baseVert + 2, baseVert, baseVert + 2, baseVert + 3);
          }
        }
      }
    }

    const createMesh = (
      p: number[],
      n: number[],
      u: number[],
      c: number[],
      i: number[],
      mat: THREE.MeshLambertMaterial
    ): THREE.Mesh | null => {
      if (p.length === 0) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      geo.setIndex(i);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = true;
      this.group.add(mesh);
      return mesh;
    };

    this.chunks.set(key, {
      opaque: createMesh(opPos, opNorm, opUv, opCol, opIdx, this.opaqueMaterial),
      transparent: createMesh(trPos, trNorm, trUv, trCol, trIdx, this.transparentMaterial),
    });
  }

  /**
   * Fast step-raycast into voxel grid for block breaking/placing.
   */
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
        if (b !== BlockId.Air && b !== BlockId.Water) {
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
