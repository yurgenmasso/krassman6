import * as THREE from 'three';
import { BlockId, CustomVehicleRecord } from '../types';
import { BLOCK_CATALOG, isFlowerBlock } from '../data/catalog';
import { InfiniteVoxelWorld } from '../world/infiniteWorld';

/**
 * Blocks considered natural terrain / immovable ground — NEVER absorbed into a custom vehicle!
 */
const NATURAL_GROUND_BLOCKS = new Set<BlockId>([
  BlockId.Air,
  BlockId.Grass,
  BlockId.IrradiatedGrass,
  BlockId.Dirt,
  BlockId.Farmland,
  BlockId.Stone,
  BlockId.Sand,
  BlockId.Snow,
  BlockId.Ice,
  BlockId.Asphalt,
  BlockId.RoadConcrete,
  BlockId.VaultWall,
  BlockId.VaultFloor,
  BlockId.SiloHatch,
  BlockId.Water,
  BlockId.PoisonLiquid,
  BlockId.RadioactiveLiquid,
  BlockId.Lava,
  BlockId.MilkLiquid,
  BlockId.Oil,
  BlockId.Gasoline,
  BlockId.AppleJuice,
  BlockId.Leaves,
  BlockId.AppleLeaves,
  BlockId.PineLeaves,
  BlockId.PalmLeaves,
  BlockId.UraniumOre,
  BlockId.SaltpeterOre,
  BlockId.IronOre,
  BlockId.CoalOre,
  BlockId.GoldOre,
  BlockId.DiamondOre,
  BlockId.LeadOre,
]);

export interface LiveCustomVehicle {
  id: string;
  name: string;
  mesh: THREE.Group;
  wheelMeshes: THREE.Object3D[];
  blocks: Array<[number, number, number, BlockId]>; // local integer offsets relative to pivot (0,0,0)
  position: THREE.Vector3;
  yaw: number;
  speed: number;
  maxSpeed: number;
  wheelSpin: number;
}

function isVehicleBuildableBlock(b: BlockId): boolean {
  if (b === BlockId.Air) return false;
  if (NATURAL_GROUND_BLOCKS.has(b)) return false;
  if (isFlowerBlock(b)) return false;
  if (BLOCK_CATALOG[b]?.liquid || BLOCK_CATALOG[b]?.isCrop) return false;
  return true;
}

/**
 * Flood-fills connected player-placed vehicle blocks starting from a VehicleSeat at (sx, sy, sz).
 * Automatically excludes natural terrain & roads.
 */
export function scanCustomVehicleAtSeat(
  world: InfiniteVoxelWorld,
  sx: number,
  sy: number,
  sz: number,
  maxBlocks = 140
): {
  blocks: Array<{ x: number; y: number; z: number; b: BlockId }>;
  wheelCount: number;
  engineCount: number;
} | null {
  const ix = Math.floor(sx);
  const iy = Math.floor(sy);
  const iz = Math.floor(sz);
  if (world.getBlock(ix, iy, iz) !== BlockId.VehicleSeat) return null;

  const visited = new Set<string>([`${ix},${iy},${iz}`]);
  const queue: Array<[number, number, number]> = [[ix, iy, iz]];
  const blocks: Array<{ x: number; y: number; z: number; b: BlockId }> = [];
  let wheelCount = 0;
  let engineCount = 0;

  const dirs = [
    [1, 0, 0], [-1, 0, 0],
    [0, 1, 0], [0, -1, 0],
    [0, 0, 1], [0, 0, -1],
  ];

  let head = 0;
  while (head < queue.length && blocks.length < maxBlocks) {
    const [x, y, z] = queue[head++];
    const b = world.getBlock(x, y, z);
    if (!isVehicleBuildableBlock(b)) continue;

    blocks.push({ x, y, z, b });
    if (b === BlockId.VehicleWheel || b === BlockId.VehicleWheelLarge) wheelCount++;
    if (b === BlockId.VehicleEngine) engineCount++;

    for (const [dx, dy, dz] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      const nz = z + dz;
      if (Math.abs(nx - ix) > 7 || Math.abs(nz - iz) > 7 || Math.abs(ny - iy) > 5) continue;
      const k = `${nx},${ny},${nz}`;
      if (visited.has(k)) continue;
      const nb = world.getBlock(nx, ny, nz);
      if (isVehicleBuildableBlock(nb)) {
        visited.add(k);
        queue.push([nx, ny, nz]);
      }
    }
  }

  return { blocks, wheelCount, engineCount };
}

function createWheelMesh3D(large: boolean): THREE.Group {
  const wg = new THREE.Group();
  const r = large ? 0.56 : 0.44;
  const w = large ? 0.54 : 0.42;
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, w, 12),
    new THREE.MeshBasicMaterial({ color: 0x111827 })
  );
  tire.rotation.z = Math.PI / 2;
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.03, 10),
    new THREE.MeshBasicMaterial({ color: 0xcbd5e1 })
  );
  rim.rotation.z = Math.PI / 2;
  const spoke = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.05, r * 0.9, 0.08),
    new THREE.MeshBasicMaterial({ color: 0x475569 })
  );
  wg.add(tire, rim, spoke);
  return wg;
}

/**
 * Builds a drivable 3D voxel mesh from local block offsets, with rotating wheel groups!
 */
export function buildCustomVehicleMesh(
  localBlocks: Array<[number, number, number, BlockId]>
): { group: THREE.Group; wheelMeshes: THREE.Object3D[]; maxSpeed: number } {
  const group = new THREE.Group();
  const wheelMeshes: THREE.Object3D[] = [];
  let wheelCount = 0;
  let engineCount = 0;

  const cubeGeo = new THREE.BoxGeometry(1, 1, 1);

  for (const [lx, ly, lz, b] of localBlocks) {
    if (b === BlockId.VehicleWheel || b === BlockId.VehicleWheelLarge) {
      wheelCount++;
      const wm = createWheelMesh3D(b === BlockId.VehicleWheelLarge);
      wm.position.set(lx, ly + 0.5, lz);
      group.add(wm);
      wheelMeshes.push(wm);
      continue;
    }

    if (b === BlockId.VehicleEngine) engineCount++;

    const meta = BLOCK_CATALOG[b];
    const col = meta?.color || '#94a3b8';
    const isGlass = b === BlockId.Glass;
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: isGlass,
      opacity: isGlass ? 0.55 : 1,
    });
    const m = new THREE.Mesh(cubeGeo, mat);
    m.position.set(lx, ly + 0.5, lz);
    group.add(m);

    if (b === BlockId.VehicleSeat) {
      // Steering wheel detail on top of Driver Seat
      const wheelRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.045, 6, 12),
        new THREE.MeshBasicMaterial({ color: 0x0f172a })
      );
      wheelRing.position.set(lx, ly + 1.05, lz - 0.35);
      wheelRing.rotation.x = 0.4;
      group.add(wheelRing);
    }
  }

  const maxSpeed = Math.min(28, 12 + Math.min(6, wheelCount) * 1.1 + engineCount * 3.5);
  return { group, wheelMeshes, maxSpeed };
}

/**
 * Converts a scanned block structure into a LiveCustomVehicle (detaching blocks from the voxel world).
 */
export function assembleCustomVehicle(
  world: InfiniteVoxelWorld,
  seatPos: THREE.Vector3,
  initialYaw: number
): LiveCustomVehicle | { error: string } {
  const scan = scanCustomVehicleAtSeat(world, seatPos.x, seatPos.y, seatPos.z);
  if (!scan) return { error: 'No se encontró un Asiento de Conductor.' };
  if (scan.wheelCount < 2) {
    return { error: 'Añade al menos 2 Ruedas de Vehículo conectadas a tu estructura para conducirlo.' };
  }

  let minY = Infinity;
  let sumX = 0;
  let sumZ = 0;
  for (const bl of scan.blocks) {
    if (bl.y < minY) minY = bl.y;
    sumX += bl.x;
    sumZ += bl.z;
  }
  const pivotX = Math.round(sumX / scan.blocks.length);
  const pivotZ = Math.round(sumZ / scan.blocks.length);

  const localBlocks: Array<[number, number, number, BlockId]> = [];
  for (const bl of scan.blocks) {
    localBlocks.push([bl.x - pivotX, bl.y - minY, bl.z - pivotZ, bl.b]);
    world.setBlock(bl.x, bl.y, bl.z, BlockId.Air, true, false);
  }
  world.flushDirtyChunks();

  const built = buildCustomVehicleMesh(localBlocks);
  const position = new THREE.Vector3(pivotX + 0.5, minY, pivotZ + 0.5);
  built.group.position.copy(position);
  built.group.rotation.y = initialYaw;

  return {
    id: `cveh_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: `Vehículo Personalizado (${localBlocks.length} blq)`,
    mesh: built.group,
    wheelMeshes: built.wheelMeshes,
    blocks: localBlocks,
    position,
    yaw: initialYaw,
    speed: 0,
    maxSpeed: built.maxSpeed,
    wheelSpin: 0,
  };
}

/**
 * Parks a LiveCustomVehicle and snaps all its voxels cleanly back into the voxel world
 * so the player can edit, add blocks, or redesign it!
 */
export function parkCustomVehicleToBlocks(world: InfiniteVoxelWorld, v: LiveCustomVehicle): number {
  const baseX = Math.floor(v.position.x);
  const baseY = Math.max(1, Math.round(v.position.y));
  const baseZ = Math.floor(v.position.z);

  // Quantize yaw to nearest 90° step for crisp voxel snapping
  const steps = ((Math.round(v.yaw / (Math.PI / 2)) % 4) + 4) % 4;
  const rot = (lx: number, lz: number): [number, number] => {
    if (steps === 1) return [lz, -lx];
    if (steps === 2) return [-lx, -lz];
    if (steps === 3) return [-lz, lx];
    return [lx, lz];
  };

  let placed = 0;
  for (const [lx, ly, lz, b] of v.blocks) {
    const [rx, rz] = rot(lx, lz);
    world.setBlock(baseX + rx, baseY + ly, baseZ + rz, b, true, false);
    placed++;
  }
  world.flushDirtyChunks();
  return placed;
}

export function exportCustomVehicleRecord(v: LiveCustomVehicle): CustomVehicleRecord {
  return {
    id: v.id,
    name: v.name,
    x: v.position.x,
    y: v.position.y,
    z: v.position.z,
    yaw: v.yaw,
    blocks: v.blocks,
  };
}

export function restoreCustomVehicle(rec: CustomVehicleRecord): LiveCustomVehicle {
  const built = buildCustomVehicleMesh(rec.blocks);
  const pos = new THREE.Vector3(rec.x, rec.y, rec.z);
  built.group.position.copy(pos);
  built.group.rotation.y = rec.yaw;
  return {
    id: rec.id,
    name: rec.name,
    mesh: built.group,
    wheelMeshes: built.wheelMeshes,
    blocks: rec.blocks,
    position: pos,
    yaw: rec.yaw,
    speed: 0,
    maxSpeed: built.maxSpeed,
    wheelSpin: 0,
  };
}
