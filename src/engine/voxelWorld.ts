import * as THREE from 'three';
import { BlockId } from '../types';
import { BLOCK_CATALOG } from '../data/catalog';
import { ATLAS_COLS, ATLAS_ROWS, getTileForFace } from './textures';

export const CHUNK_SIZE = 16;
export const CHUNKS_X = 6; // 96 blocks wide (X: 0..46 green hills & forests, 46..51 beach, 52..95 deep clean ocean!)
export const CHUNKS_Z = 4; // 64 blocks deep
export const WORLD_X = CHUNK_SIZE * CHUNKS_X;
export const WORLD_Y = 28;
export const WORLD_Z = CHUNK_SIZE * CHUNKS_Z;
export const WATER_LEVEL = 6;

interface ChunkMeshes {
  opaque: THREE.Mesh | null;
  transparent: THREE.Mesh | null;
  emissive: THREE.Mesh | null;
}

const FACES: Array<{
  dir: [number, number, number];
  faceType: 'top' | 'bottom' | 'side';
  shade: number;
  corners: Array<[number, number, number, number, number]>;
}> = [
  {
    // +Y top (1.0)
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
    // -Y bottom (0.58)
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
    // +X east (0.74)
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
    // -X west (0.74)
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
    // +Z south (0.86)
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
    // -Z north (0.86)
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

export class VoxelWorld {
  public readonly data = new Uint8Array(WORLD_X * WORLD_Y * WORLD_Z);
  public readonly group = new THREE.Group();
  private chunks = new Map<string, ChunkMeshes>();
  private dirtyChunks = new Set<string>();
  public readonly modifiedBlocks = new Map<string, BlockId>();

  constructor(
    private opaqueMaterial: THREE.MeshBasicMaterial,
    private transparentMaterial: THREE.MeshBasicMaterial,
    private emissiveMaterial: THREE.MeshBasicMaterial
  ) {
    this.generateNaturalTerrain();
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
    if (b === BlockId.Air) return false;
    const meta = BLOCK_CATALOG[b];
    return !meta?.walkThrough;
  }

  public isOpaqueSolid(x: number, y: number, z: number): boolean {
    const b = this.getBlock(x, y, z);
    if (b === BlockId.Air) return false;
    return !BLOCK_CATALOG[b]?.transparent;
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

  public setBlock(
    x: number,
    y: number,
    z: number,
    id: BlockId,
    recordModification = true,
    immediateRebuild = true
  ) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    if (!this.inBounds(ix, iy, iz) || iy === 0) return;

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

    if (immediateRebuild) this.flushDirtyChunks();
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
    this.generateNaturalTerrain();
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

  public carveCrater(cx: number, cy: number, cz: number, radius: number): number {
    let destroyed = 0;
    const r2 = radius * radius;
    const minX = Math.max(1, Math.floor(cx - radius));
    const maxX = Math.min(WORLD_X - 2, Math.ceil(cx + radius));
    const minY = Math.max(1, Math.floor(cy - radius * 0.72));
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
            if (b !== BlockId.Air && b !== BlockId.Water) {
              const target = y <= WATER_LEVEL && x >= 48 ? BlockId.Water : BlockId.Air;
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

  /**
   * Natural creative world:
   * - X: 0..45 lush rolling green hills + flat creative building meadow + oak forests
   * - X: 46..51 golden sandy beach
   * - X: 52..95 wide, deep, 100% clean ocean (ZERO pre-placed boats or floating objects!)
   */
  private generateNaturalTerrain() {
    for (let x = 0; x < WORLD_X; x++) {
      for (let z = 0; z < WORLD_Z; z++) {
        const coastLine = 49 + Math.sin(z * 0.08) * 3.2;
        let height = 7;

        if (x > coastLine + 3) {
          // Deep clean ocean
          height = 2;
        } else if (x > coastLine - 3) {
          // Gentle sandy beach slope into water
          const t = (x - (coastLine - 3)) / 6;
          height = Math.round(7 - t * 4.2);
        } else {
          // Rolling green hills + smooth meadow around spawn (x=28, z=32)
          const hill =
            Math.sin(x * 0.11) * Math.cos(z * 0.1) * 2.2 +
            Math.sin((x + z) * 0.065) * 1.4;
          height = Math.round(7.4 + hill);

          // Nice flat creative building meadow near spawn
          const dMeadow = Math.hypot(x - 28, z - 32);
          if (dMeadow < 12) {
            height = 7;
          }
        }

        const isBeach = x > coastLine - 4 && height <= WATER_LEVEL + 1;
        for (let y = 0; y <= height; y++) {
          let b = BlockId.Stone;
          if (y === 0) b = BlockId.Stone;
          else if (y < height - 2) b = BlockId.Stone;
          else if (y < height) b = isBeach ? BlockId.Sand : BlockId.Dirt;
          else b = isBeach ? BlockId.Sand : BlockId.Grass;
          this.data[this.index(x, y, z)] = b;
        }

        // Fill ocean water up to WATER_LEVEL
        if (height < WATER_LEVEL) {
          for (let y = height + 1; y <= WATER_LEVEL; y++) {
            this.data[this.index(x, y, z)] = BlockId.Water;
          }
        }
      }
    }

    // Scenic forest trees away from spawn meadow & beach
    const treeCoords: Array<[number, number]> = [
      [8, 10], [15, 8], [22, 12], [35, 10], [41, 15],
      [10, 22], [14, 34], [8, 46], [16, 52], [25, 54],
      [36, 50], [42, 44], [38, 22], [12, 40], [20, 18],
    ];
    for (const [tx, tz] of treeCoords) {
      const sy = this.getSurfaceY(tx, tz);
      if (this.getBlock(tx, sy - 1, tz) === BlockId.Grass) {
        this.placeTree(tx, sy, tz);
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

  /**
   * Simple 0-GPU-cost corner Ambient Occlusion for crisp Minecraft-style voxel depth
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
      const side1 = this.isOpaqueSolid(x + sx, y + ny, z) ? 1 : 0;
      const side2 = this.isOpaqueSolid(x, y + ny, z + sz) ? 1 : 0;
      const corner = this.isOpaqueSolid(x + sx, y + ny, z + sz) ? 1 : 0;
      occ = side1 && side2 ? 3 : side1 + side2 + corner;
    } else if (nx !== 0) {
      const side1 = this.isOpaqueSolid(x + nx, y + sy, z) ? 1 : 0;
      const side2 = this.isOpaqueSolid(x + nx, y, z + sz) ? 1 : 0;
      const corner = this.isOpaqueSolid(x + nx, y + sy, z + sz) ? 1 : 0;
      occ = side1 && side2 ? 3 : side1 + side2 + corner;
    } else {
      const side1 = this.isOpaqueSolid(x + sx, y, z + nz) ? 1 : 0;
      const side2 = this.isOpaqueSolid(x, y + sy, z + nz) ? 1 : 0;
      const corner = this.isOpaqueSolid(x + sx, y + sy, z + nz) ? 1 : 0;
      occ = side1 && side2 ? 3 : side1 + side2 + corner;
    }

    return 1 - occ * 0.11;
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
      if (existing.emissive) {
        this.group.remove(existing.emissive);
        existing.emissive.geometry.dispose();
      }
    }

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

    const startX = cx * CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;
    const du = 1 / ATLAS_COLS;
    const dv = 1 / ATLAS_ROWS;
    const eps = 0.0015;

    for (let x = startX; x < startX + CHUNK_SIZE; x++) {
      for (let y = 0; y < WORLD_Y; y++) {
        for (let z = startZ; z < startZ + CHUNK_SIZE; z++) {
          const block = this.data[this.index(x, y, z)] as BlockId;
          if (block === BlockId.Air) continue;

          const meta = BLOCK_CATALOG[block];
          const isTrans = !!meta?.transparent;
          const isEmissive = !!meta?.emissive;

          const pos = isEmissive ? emPos : isTrans ? trPos : opPos;
          const uv = isEmissive ? emUv : isTrans ? trUv : opUv;
          const col = isEmissive ? emCol : isTrans ? trCol : opCol;
          const idx = isEmissive ? emIdx : isTrans ? trIdx : opIdx;

          for (const face of FACES) {
            const nx = x + face.dir[0];
            const ny = y + face.dir[1];
            const nz = z + face.dir[2];

            const neighbor = this.getBlock(nx, ny, nz);
            if (neighbor !== BlockId.Air) {
              const nTrans = !!BLOCK_CATALOG[neighbor]?.transparent;
              if (!isTrans && !nTrans) continue;
              if (isTrans && neighbor === block) continue;
              // Eliminate water vs solid Z-fighting completely
              if (block === BlockId.Water && !nTrans) continue;
            }

            const tile = getTileForFace(block, face.faceType);
            const tCol = tile % ATLAS_COLS;
            const tRow = Math.floor(tile / ATLAS_COLS);
            const u0 = tCol * du + eps;
            const u1 = (tCol + 1) * du - eps;
            const vTop = 1 - tRow * dv - eps;
            const vBot = 1 - (tRow + 1) * dv + eps;

            const baseVert = pos.length / 3;
            const yOffset = block === BlockId.Water && face.faceType === 'top' ? -0.08 : 0;

            for (const [vx, vy, vz, cu, cv] of face.corners) {
              pos.push(x + vx, y + vy + (vy === 1 ? yOffset : 0), z + vz);
              uv.push(cu === 0 ? u0 : u1, cv === 0 ? vBot : vTop);
              const ao = isTrans || isEmissive
                ? 1.0
                : this.vertexAO(x, y, z, face.dir[0], face.dir[1], face.dir[2], vx, vy, vz);
              const s = isEmissive ? 1.0 : face.shade * ao;
              col.push(s, s, s);
            }

            idx.push(baseVert, baseVert + 1, baseVert + 2, baseVert, baseVert + 2, baseVert + 3);
          }
        }
      }
    }

    const createMesh = (
      p: number[],
      u: number[],
      c: number[],
      i: number[],
      mat: THREE.MeshBasicMaterial
    ): THREE.Mesh | null => {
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

    this.chunks.set(key, {
      opaque: createMesh(opPos, opUv, opCol, opIdx, this.opaqueMaterial),
      transparent: createMesh(trPos, trUv, trCol, trIdx, this.transparentMaterial),
      emissive: createMesh(emPos, emUv, emCol, emIdx, this.emissiveMaterial),
    });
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
