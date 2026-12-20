import * as THREE from 'three';
import { BlockId } from '../types';
import { BLOCK_CATALOG } from '../data/catalog';
import { InfiniteVoxelWorld } from '../world/infiniteWorld';
import { sfx } from '../audio/sfx';

const STRUCTURAL_BLOCKS = new Set<BlockId>([
  BlockId.Planks,
  BlockId.Brick,
  BlockId.Cobble,
  BlockId.Glass,
  BlockId.CityCyan,
  BlockId.CityTerracotta,
  BlockId.CityWhite,
  BlockId.Stairs,
  BlockId.Fence,
  BlockId.DoorClosed,
  BlockId.DoorClosedTop,
  BlockId.DoorOpen,
  BlockId.DoorOpenTop,
  BlockId.VaultRusted,
  BlockId.TorchBlock,
  BlockId.Wool,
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

const GROUND_SUPPORT_BLOCKS = new Set<BlockId>([
  BlockId.Grass,
  BlockId.IrradiatedGrass,
  BlockId.Dirt,
  BlockId.Stone,
  BlockId.Sand,
  BlockId.Snow,
  BlockId.Asphalt,
  BlockId.RoadConcrete,
  BlockId.VaultWall,
  BlockId.VaultFloor,
  BlockId.IronBlock,
  BlockId.LeadBlock,
]);

interface FallingVoxel {
  lx: number;
  ly: number;
  lz: number;
  blockId: BlockId;
}

interface CollapsingStructure {
  group: THREE.Group;
  pivot: THREE.Vector3;
  tipAxis: THREE.Vector3;
  tipDir: THREE.Vector3;
  angle: number;
  angVel: number;
  velY: number;
  gravityTorque: number;
  sampleVoxels: FallingVoxel[];
  age: number;
  maxAge: number;
  impactedBlocks: number;
  secondaryChecked: boolean;
}

interface RubbleParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotSpeed: THREE.Vector3;
  age: number;
  maxAge: number;
}

function disposeGroup(obj: THREE.Object3D) {
  obj.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    if (m.material) {
      if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
      else m.material.dispose();
    }
  });
}

/**
 * Realistic Structural Building Collapse Physics (Krassman 3.0.0):
 * - Zero overhead when idle
 * - Evaluates structural support & lateral balance after explosions or wall/corner removal
 * - Detaches unsupported/imbalanced sections into a voxel THREE.Group that tilts & falls
 *   specifically toward the unsupported side with physical variation
 * - Impacts neighboring buildings, breaking blocks in the collision zone and triggering
 *   secondary collapses, dust/rubble particles, and clean GPU disposal!
 */
export class StructuralPhysicsSystem {
  private collapses: CollapsingStructure[] = [];
  private particles: RubbleParticle[] = [];
  private sharedCubeGeo = new THREE.BoxGeometry(1, 1, 1);
  private sharedDustGeo = new THREE.BoxGeometry(0.65, 0.65, 0.65);
  private secondaryQueue: Array<{ x: number; y: number; z: number; delay: number }> = [];

  constructor(
    private scene: THREE.Scene,
    private world: InfiniteVoxelWorld,
    private onNotify?: (msg: string) => void
  ) {}

  public getActiveCollapseCenters(): THREE.Vector3[] {
    return this.collapses.map((c) => c.pivot);
  }

  public isActive(): boolean {
    return this.collapses.length > 0 || this.particles.length > 0 || this.secondaryQueue.length > 0;
  }

  /**
   * Checks structural stability around a damaged position (x, y, z).
   * Called after block break, TNT, or Nuclear shockwave!
   */
  public checkSupportAround(cx: number, cy: number, cz: number, searchRadius = 4) {
    if (this.collapses.length >= 6) return; // mobile/PC FPS cap on simultaneous collapses

    const ix = Math.floor(cx);
    const iy = Math.floor(cy);
    const iz = Math.floor(cz);
    const visitedGlobal = new Set<string>();

    // Find candidate structural blocks above or beside the damage
    const seeds: Array<[number, number, number]> = [];
    for (let dy = 0; dy <= Math.min(8, searchRadius + 3); dy++) {
      for (let dx = -searchRadius; dx <= searchRadius; dx += 2) {
        for (let dz = -searchRadius; dz <= searchRadius; dz += 2) {
          const bx = ix + dx;
          const by = iy + dy;
          const bz = iz + dz;
          const b = this.world.getBlock(bx, by, bz);
          if (STRUCTURAL_BLOCKS.has(b)) {
            seeds.push([bx, by, bz]);
          }
        }
      }
    }

    for (const [sx, sy, sz] of seeds) {
      if (this.collapses.length >= 6) break;
      const sk = `${sx},${sy},${sz}`;
      if (visitedGlobal.has(sk)) continue;

      const cluster = this.collectStructuralCluster(sx, sy, sz, visitedGlobal, 340);
      if (cluster.length < 14) continue;

      this.evaluateAndMaybeCollapse(cluster, ix, iz);
    }
  }

  private collectStructuralCluster(
    startX: number,
    startY: number,
    startZ: number,
    visitedGlobal: Set<string>,
    maxBlocks: number
  ): Array<{ x: number; y: number; z: number; b: BlockId }> {
    const out: Array<{ x: number; y: number; z: number; b: BlockId }> = [];
    const queue: Array<[number, number, number]> = [[startX, startY, startZ]];
    const startB = this.world.getBlock(startX, startY, startZ);
    if (!STRUCTURAL_BLOCKS.has(startB)) return out;
    visitedGlobal.add(`${startX},${startY},${startZ}`);

    let head = 0;
    const dirs = [
      [1, 0, 0], [-1, 0, 0],
      [0, 1, 0], [0, -1, 0],
      [0, 0, 1], [0, 0, -1],
    ];

    while (head < queue.length && out.length < maxBlocks) {
      const [x, y, z] = queue[head++];
      const b = this.world.getBlock(x, y, z);
      if (!STRUCTURAL_BLOCKS.has(b)) continue;
      out.push({ x, y, z, b });

      for (const [dx, dy, dz] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        const nz = z + dz;
        if (Math.abs(nx - startX) > 13 || Math.abs(nz - startZ) > 13 || ny - startY > 22 || startY - ny > 6) {
          continue;
        }
        const k = `${nx},${ny},${nz}`;
        if (visitedGlobal.has(k)) continue;
        const nb = this.world.getBlock(nx, ny, nz);
        if (STRUCTURAL_BLOCKS.has(nb)) {
          visitedGlobal.add(k);
          queue.push([nx, ny, nz]);
        }
      }
    }
    return out;
  }

  private evaluateAndMaybeCollapse(
    cluster: Array<{ x: number; y: number; z: number; b: BlockId }>,
    damageX: number,
    damageZ: number
  ) {
    let minY = Infinity;
    let maxY = -Infinity;
    let sumX = 0;
    let sumY = 0;
    let sumZ = 0;
    const footprintCols = new Set<string>();
    const supportedCols = new Set<string>();
    let supX = 0;
    let supZ = 0;
    let supCount = 0;

    for (const c of cluster) {
      if (c.y < minY) minY = c.y;
      if (c.y > maxY) maxY = c.y;
      sumX += c.x;
      sumY += c.y;
      sumZ += c.z;
      footprintCols.add(`${c.x},${c.z}`);
    }

    const height = maxY - minY + 1;
    if (height < 3) return;

    // Check which bottom columns actually rest on solid ground support
    for (const c of cluster) {
      if (c.y <= minY + 1) {
        const below = this.world.getBlock(c.x, c.y - 1, c.z);
        if (GROUND_SUPPORT_BLOCKS.has(below)) {
          const colKey = `${c.x},${c.z}`;
          if (!supportedCols.has(colKey)) {
            supportedCols.add(colKey);
            supX += c.x;
            supZ += c.z;
            supCount++;
          }
        }
      }
    }

    const cmX = sumX / cluster.length;
    const cmY = sumY / cluster.length;
    const cmZ = sumZ / cluster.length;
    const supportRatio = supCount / Math.max(1, footprintCols.size);

    let tipDirX = 0;
    let tipDirZ = 0;
    let shouldCollapse = false;

    if (supCount === 0) {
      // Completely undermined / floating section! Fall toward damage side with slight natural variance
      shouldCollapse = true;
      tipDirX = damageX - cmX + (Math.random() - 0.5) * 1.4;
      tipDirZ = damageZ - cmZ + (Math.random() - 0.5) * 1.4;
    } else {
      const scX = supX / supCount;
      const scZ = supZ / supCount;
      const offsetX = cmX - scX;
      const offsetZ = cmZ - scZ;
      const imbalance = Math.hypot(offsetX, offsetZ);

      // Tip if base support dropped below 36% OR center of mass overhangs remaining support!
      if (supportRatio < 0.36 || (imbalance > 1.25 && supportRatio < 0.62)) {
        shouldCollapse = true;
        // Falls EXACTLY toward the side that lost support (away from remaining support centroid!)
        tipDirX = offsetX + (Math.random() - 0.5) * 0.35;
        tipDirZ = offsetZ + (Math.random() - 0.5) * 0.35;
      }
    }

    if (!shouldCollapse) return;

    const tipDir = new THREE.Vector3(tipDirX, 0, tipDirZ);
    if (tipDir.lengthSq() < 0.01) {
      const a = Math.random() * Math.PI * 2;
      tipDir.set(Math.cos(a), 0, Math.sin(a));
    }
    tipDir.normalize();

    // Horizontal rotation axis perpendicular to tipping direction (right-hand rule: cross(UP, tipDir))
    const tipAxis = new THREE.Vector3(0, 1, 0).cross(tipDir).normalize();

    // Pivot sits at the bottom edge of the building along the tipping side
    const pivot = new THREE.Vector3(
      supCount > 0 ? supX / supCount + 0.5 : cmX + 0.5,
      minY,
      supCount > 0 ? supZ / supCount + 0.5 : cmZ + 0.5
    );

    // Detach blocks from voxel world & build lightweight instanced/grouped voxel body
    const group = new THREE.Group();
    group.position.copy(pivot);

    // Group voxels by color so we use 1 InstancedMesh per color (60 FPS even for 340-block skyscrapers!)
    const byColor = new Map<string, Array<{ lx: number; ly: number; lz: number }>>();
    const sampleVoxels: FallingVoxel[] = [];

    for (let i = 0; i < cluster.length; i++) {
      const c = cluster[i];
      this.world.setBlock(c.x, c.y, c.z, BlockId.Air, true, false);
      const col = BLOCK_CATALOG[c.b]?.color || '#94a3b8';
      const lx = c.x + 0.5 - pivot.x;
      const ly = c.y + 0.5 - pivot.y;
      const lz = c.z + 0.5 - pivot.z;

      let arr = byColor.get(col);
      if (!arr) {
        arr = [];
        byColor.set(col, arr);
      }
      arr.push({ lx, ly, lz });

      // Keep outer/upper voxels for fast neighbor-building collision checks
      if (i % 4 === 0 || c.y >= maxY - 1) {
        sampleVoxels.push({ lx, ly, lz, blockId: c.b });
      }
    }
    this.world.flushDirtyChunks(4);

    const dummy = new THREE.Object3D();
    for (const [hex, list] of byColor.entries()) {
      const mat = new THREE.MeshBasicMaterial({ color: hex });
      const inst = new THREE.InstancedMesh(this.sharedCubeGeo, mat, list.length);
      for (let i = 0; i < list.length; i++) {
        dummy.position.set(list[i].lx, list[i].ly, list[i].lz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    }

    this.scene.add(group);
    this.spawnDustBurst(pivot.clone().add(new THREE.Vector3(0, 1, 0)), 12, '#94a3b8');
    sfx.playBreak();

    this.collapses.push({
      group,
      pivot,
      tipAxis,
      tipDir,
      angle: 0.04,
      angVel: 0.25 + Math.random() * 0.22,
      velY: supCount === 0 ? -1.5 : 0,
      gravityTorque: 1.45 + Math.random() * 0.55,
      sampleVoxels,
      age: 0,
      maxAge: 3.4 + Math.random() * 0.8,
      impactedBlocks: 0,
      secondaryChecked: false,
    });

    this.onNotify?.('¡Un edificio perdió soporte y se está derrumbando!');
  }

  private spawnDustBurst(center: THREE.Vector3, count: number, colorHex: string) {
    if (this.particles.length > 90) return;
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.sharedDustGeo, mat.clone());
      mesh.position.set(
        center.x + (Math.random() - 0.5) * 3.5,
        center.y + Math.random() * 2.5,
        center.z + (Math.random() - 0.5) * 3.5
      );
      const s = 0.5 + Math.random() * 1.1;
      mesh.scale.set(s, s, s);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 7,
          2.5 + Math.random() * 6,
          (Math.random() - 0.5) * 7
        ),
        rotSpeed: new THREE.Vector3(Math.random() * 4, Math.random() * 4, Math.random() * 4),
        age: 0,
        maxAge: 1.4 + Math.random() * 1.0,
      });
    }
    mat.dispose();
  }

  public update(dt: number) {
    // Process queued secondary collapses (from building-on-building impacts!)
    for (let i = this.secondaryQueue.length - 1; i >= 0; i--) {
      this.secondaryQueue[i].delay -= dt;
      if (this.secondaryQueue[i].delay <= 0) {
        const q = this.secondaryQueue.splice(i, 1)[0];
        this.checkSupportAround(q.x, q.y, q.z, 3);
      }
    }

    // Update falling/tilting buildings
    const tmpVec = new THREE.Vector3();
    for (let i = this.collapses.length - 1; i >= 0; i--) {
      const c = this.collapses[i];
      c.age += dt;

      // Torque increases as center of mass leans further over (sin(angle) + baseline)
      c.angVel += (c.gravityTorque * (0.45 + Math.sin(Math.min(Math.PI / 2, c.angle)))) * dt;
      c.angle = Math.min(Math.PI * 0.52, c.angle + c.angVel * dt);

      // Vertical gravity shear as it breaks loose
      c.velY = Math.max(-18, c.velY - 9.5 * dt);
      c.pivot.y += c.velY * dt * (c.angle > 0.25 ? 0.55 : 0.18);
      c.pivot.x += c.tipDir.x * c.angVel * dt * 0.45;
      c.pivot.z += c.tipDir.z * c.angVel * dt * 0.45;

      c.group.position.copy(c.pivot);
      c.group.quaternion.setFromAxisAngle(c.tipAxis, c.angle);

      // Check collision of falling voxels against neighboring buildings!
      let brokeNeighbor = false;
      let hitPos: THREE.Vector3 | null = null;
      for (let v = 0; v < c.sampleVoxels.length; v += 2) {
        const sv = c.sampleVoxels[v];
        tmpVec.set(sv.lx, sv.ly, sv.lz).applyQuaternion(c.group.quaternion).add(c.pivot);
        const wx = Math.floor(tmpVec.x);
        const wy = Math.floor(tmpVec.y);
        const wz = Math.floor(tmpVec.z);
        const existing = this.world.getBlock(wx, wy, wz);
        if (STRUCTURAL_BLOCKS.has(existing)) {
          // Smash blocks of the neighboring building in the impact zone!
          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              for (let dz = -1; dz <= 1; dz++) {
                const nb = this.world.getBlock(wx + dx, wy + dy, wz + dz);
                if (STRUCTURAL_BLOCKS.has(nb)) {
                  this.world.setBlock(wx + dx, wy + dy, wz + dz, BlockId.Air, true, false);
                  c.impactedBlocks++;
                  brokeNeighbor = true;
                }
              }
            }
          }
          hitPos = new THREE.Vector3(wx, wy, wz);
        }
      }

      if (brokeNeighbor) {
        this.world.flushDirtyChunks(3);
        if (hitPos) {
          this.spawnDustBurst(hitPos, 8, '#cbd5e1');
          if (!c.secondaryChecked) {
            c.secondaryChecked = true;
            this.secondaryQueue.push({ x: hitPos.x, y: hitPos.y, z: hitPos.z, delay: 0.35 });
          }
        }
      }

      const groundY = this.world.getSurfaceY(c.pivot.x + c.tipDir.x * 3, c.pivot.z + c.tipDir.z * 3);
      const settled = c.angle >= Math.PI * 0.49 || c.pivot.y <= groundY - 2 || c.age >= c.maxAge;

      if (settled) {
        const crashPoint = c.pivot.clone().addScaledVector(c.tipDir, 4);
        crashPoint.y = Math.max(groundY, c.pivot.y);
        this.spawnDustBurst(crashPoint, 18, '#64748b');
        sfx.playBreak();

        this.scene.remove(c.group);
        disposeGroup(c.group);
        this.collapses.splice(i, 1);
      }
    }

    // Update voxel rubble & dust particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      p.vel.y -= 18 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotSpeed.x * dt;
      p.mesh.rotation.y += p.rotSpeed.y * dt;
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 0.9 * (1 - p.age / p.maxAge));

      if (p.age >= p.maxAge) {
        this.scene.remove(p.mesh);
        mat.dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  public clearAll() {
    for (const c of this.collapses) {
      this.scene.remove(c.group);
      disposeGroup(c.group);
    }
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    this.collapses = [];
    this.particles = [];
    this.secondaryQueue = [];
  }
}
