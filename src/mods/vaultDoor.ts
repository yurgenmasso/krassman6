import * as THREE from 'three';
import { PlacedVaultDoorRecord } from '../types';

export interface LiveVaultDoor {
  record: PlacedVaultDoorRecord;
  group: THREE.Group;
  retractStage: THREE.Group;   // Stage 1: recedes inward (-Z)
  gearPivot: THREE.Group;      // Stage 2: rolls & translates right (+X)
  pistonCarriage: THREE.Group; // Horizontal carriage along guide rail
  pistonRod: THREE.Mesh;       // Articulated hydraulic piston rod connecting carriage to door
  openProgress: number;        // 0 = sealed closed, 1 = fully open
  readonly blocksRadiation: boolean;
  readonly blocksShockwave: boolean;
}

/**
 * Generates a crisp, 100% upright Vault Number emblem inside a bright yellow circle.
 */
function createVaultNumberTexture(vaultNum: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  // Dark steel outer background
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 128, 128);

  // Outer dark metallic rim
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();

  // Bright yellow central circle
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fill();

  // Subtle inner gold ring accent
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(64, 64, 46, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp 100% upright dark vault number centered inside the yellow circle
  const label = String(vaultNum);
  ctx.fillStyle = '#0f172a';
  ctx.font = label.length >= 3 ? '900 44px monospace' : '900 52px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 64, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Fallout-inspired Surface Armored Gear Vault Door (Iron & Lead):
 * - Measures and fits EXACTLY inside a 3x3 block opening (width = 3.0, height = 3.0, depth = 1.0)
 *   flush with the gray entrance wall (zero gaps, zero protruding box).
 * - Upright Vault number inside a yellow circle dead-center on BOTH front (+Z) and back (-Z).
 * - Articulated hydraulic piston arm & rail behind the wall pulls the door inward (-Z)
 *   and rolls it cleanly to the right (+X) on open (and reverses to sealed flush on close).
 */
export function createVaultDoor(record: PlacedVaultDoorRecord): LiveVaultDoor {
  const group = new THREE.Group();
  group.position.set(record.x, record.y, record.z);
  group.rotation.y = record.rotY;

  const frameMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
  const trimMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const steelMat = new THREE.MeshBasicMaterial({ color: 0x64748b });
  const discMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
  const yellowMat = new THREE.MeshBasicMaterial({ color: 0xeab308 });
  const chromeMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });

  // Exact 3x3 flush armored steel frame embedded inside [-1.5, +1.5] x [0, 3.0] x [-0.5, +0.5]
  const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.0, 1.02), frameMat);
  leftJamb.position.set(-1.44, 1.5, 0);
  const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.0, 1.02), frameMat);
  rightJamb.position.set(1.44, 1.5, 0);
  const topHeader = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.18, 1.02), frameMat);
  topHeader.position.set(0, 2.93, 0);
  const bottomSill = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.1, 1.02), trimMat);
  bottomSill.position.set(0, 0.05, 0);
  group.add(leftJamb, rightJamb, topHeader, bottomSill);

  // Horizontal Guide Rail behind the portal wall (inside vestibule)
  const guideRail = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.2, 0.2), trimMat);
  guideRail.position.set(1.25, 1.5, -1.28);
  const railAccent = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.07, 0.22), yellowMat);
  railAccent.position.set(1.25, 1.5, -1.28);
  group.add(guideRail, railAccent);

  // Articulated Hydraulic Carriage + Piston Arm Mechanism
  const pistonCarriage = new THREE.Group();
  pistonCarriage.position.set(0, 1.5, -1.28);

  const motorBlock = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.46), steelMat);
  const motorStripe = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.48), yellowMat);
  motorStripe.position.y = 0.14;
  const cylinderSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.58, 12), trimMat);
  cylinderSleeve.rotation.x = Math.PI / 2;
  cylinderSleeve.position.set(0, 0, 0.3);
  const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 10), chromeMat);
  pistonRod.rotation.x = Math.PI / 2;
  pistonRod.position.set(0, 0, 0.68);
  const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.22), yellowMat);
  coupler.position.set(0, 0, 0.06);
  pistonCarriage.add(motorBlock, motorStripe, cylinderSleeve, pistonRod, coupler);
  group.add(pistonCarriage);

  // Exact 3x3 Circular Armored Gear Door Assembly (centered at y = 1.50, diameter = 2.98)
  const retractStage = new THREE.Group();
  retractStage.position.set(0, 1.5, 0);

  const gearPivot = new THREE.Group();

  // Main circular armored disc (radius 1.30 -> diameter 2.60, flush thickness 0.72 inside 1.0-block wall)
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.72, 24), discMat);
  disc.rotation.x = Math.PI / 2;
  gearPivot.add(disc);

  // Subtle recessed metallic ring around the central yellow circle
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.76, 24), trimMat);
  bezel.rotation.x = Math.PI / 2;
  gearPivot.add(bezel);

  // 100% UPRIGHT Vault Number inside Yellow Circle ONLY on the EXTERIOR (+Z) face!
  // Interior (-Z) face is clean brushed metallic steel with no number.
  const numTex = createVaultNumberTexture(record.vaultNumber || 111);
  const emblemMat = new THREE.MeshBasicMaterial({ map: numTex });
  const frontEmblem = new THREE.Mesh(new THREE.CircleGeometry(0.86, 24), emblemMat);
  frontEmblem.position.set(0, 0, 0.39);
  const backCleanPlate = new THREE.Mesh(new THREE.CircleGeometry(0.86, 24), steelMat);
  backCleanPlate.position.set(0, 0, -0.39);
  backCleanPlate.rotation.y = Math.PI;
  gearPivot.add(frontEmblem, backCleanPlate);

  // 10 beveled gear cogs reaching radius 1.48 (full gear diameter = 2.96 -> exact 3x3 block fit!)
  const toothGeo = new THREE.BoxGeometry(0.28, 0.26, 0.62);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, steelMat);
    tooth.position.set(Math.cos(a) * 1.34, Math.sin(a) * 1.34, 0);
    tooth.rotation.z = a;
    gearPivot.add(tooth);
  }

  retractStage.add(gearPivot);
  group.add(retractStage);

  const door: LiveVaultDoor = {
    record,
    group,
    retractStage,
    gearPivot,
    pistonCarriage,
    pistonRod,
    openProgress: record.open ? 1 : 0,
    blocksRadiation: true,
    blocksShockwave: true,
  };
  applyVaultDoorTransform(door);
  return door;
}

function applyVaultDoorTransform(door: LiveVaultDoor) {
  const p = door.openProgress;
  // Phase 1 (0 -> 0.35): Hydraulic arm retracts door backward inward (-Z)
  const retractT = Math.min(1, p / 0.35);
  // Phase 2 (0.35 -> 1.0): Carriage slides & door rolls right (+X) into side pocket
  const rollT = p <= 0.35 ? 0 : (p - 0.35) / 0.65;

  const doorZ = -retractT * 0.86;
  const slideX = rollT * 2.95;

  door.retractStage.position.z = doorZ;
  door.gearPivot.position.x = slideX;
  // Strictly upright (0 rad) when sealed; smoothly rolls while sliding open
  door.gearPivot.rotation.z = -rollT * Math.PI * 1.15;

  door.pistonCarriage.position.x = slideX;
  const rodLen = Math.max(0.2, 1.04 - retractT * 0.8);
  door.pistonRod.scale.y = rodLen;
  door.pistonRod.position.z = 0.22 + rodLen * 0.5;
}

export function updateVaultDoor(door: LiveVaultDoor, dt: number) {
  const target = door.record.open ? 1 : 0;
  if (Math.abs(door.openProgress - target) < 0.004) {
    door.openProgress = target;
  } else {
    const dir = target > door.openProgress ? 1 : -1;
    door.openProgress = Math.max(0, Math.min(1, door.openProgress + dir * dt * 0.85));
  }
  applyVaultDoorTransform(door);
}

/**
 * Returns true if the Vault Door is NOT fully open (closed or still moving)
 * and the entity cylinder at (x, y..y+entityHeight, z) with given radius intersects the 3x3 doorway.
 */
export function isBlockedByVaultDoor(
  door: LiveVaultDoor,
  x: number,
  y: number,
  z: number,
  radius = 0.3,
  entityHeight = 1.7
): boolean {
  // Only passable when fully open!
  if (door.openProgress >= 0.94 && door.record.open) return false;

  const dyTop = y + entityHeight;
  if (dyTop <= door.record.y + 0.02 || y >= door.record.y + 3.02) return false;

  // Transform world (x, z) into door local space (inverse rotation by -rotY)
  const dx = x - door.record.x;
  const dz = z - door.record.z;
  const cos = Math.cos(door.record.rotY);
  const sin = Math.sin(door.record.rotY);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;

  // Solid 3x3 doorway barrier (width 3.0 -> [-1.5, +1.5], depth 1.0 -> [-0.5, +0.5])
  return Math.abs(lx) <= 1.52 + radius && Math.abs(lz) <= 0.54 + radius;
}
