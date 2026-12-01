import * as THREE from 'three';
import { PlacedVaultDoorRecord } from '../types';

export interface LiveVaultDoor {
  record: PlacedVaultDoorRecord;
  group: THREE.Group;
  retractStage: THREE.Group; // Stage 1: recedes inward (-Z)
  gearPivot: THREE.Group;    // Stage 2: rolls & translates right (+X)
  pistonCarriage: THREE.Group; // Horizontal carriage along guide rail
  pistonRod: THREE.Mesh;     // Articulated hydraulic piston rod connecting carriage to door
  openProgress: number;      // 0 = sealed closed, 1 = fully open
  readonly blocksRadiation: boolean;
  readonly blocksShockwave: boolean;
}

/**
 * Generates a crisp, 100% upright, high-contrast Vault Number texture.
 */
function createVaultNumberTexture(vaultNum: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 46px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(vaultNum), 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Fallout-inspired Surface Armored Gear Vault Door (Iron & Lead):
 * - Fits flush into a 3x3 surface wall/rock opening with zero gaps or floating parts.
 * - Numbered emblem is ALWAYS 100% upright & legible (using front/back Plane/Circle geometry).
 * - Visible articulated hydraulic piston arm & rail mechanism pulls the door inward (-Z)
 *   and slides/rolls it to the right (+X) when opening (and reverses on close).
 */
export function createVaultDoor(record: PlacedVaultDoorRecord): LiveVaultDoor {
  const group = new THREE.Group();
  group.position.set(record.x, record.y, record.z);
  group.rotation.y = record.rotY;

  const frameMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
  const trimMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const steelMat = new THREE.MeshBasicMaterial({ color: 0x64748b });
  const yellowMat = new THREE.MeshBasicMaterial({ color: 0xeab308 });
  const chromeMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });

  // Heavy Iron & Lead flush outer frame (embedded cleanly into surrounding 3x3 wall opening)
  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.2, 1.15), frameMat);
  leftPillar.position.set(-1.72, 1.6, 0);
  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.2, 1.15), frameMat);
  rightPillar.position.set(1.72, 1.6, 0);
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.65, 1.18), frameMat);
  topBeam.position.set(0, 3.25, 0);
  const bottomThreshold = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.16, 1.18), trimMat);
  bottomThreshold.position.set(0, 0.08, 0);
  group.add(leftPillar, rightPillar, topBeam, bottomThreshold);

  // Overhead Vault Number Sign (upright planes on BOTH front +Z and back -Z)
  const numTex = createVaultNumberTexture(record.vaultNumber || 111);
  const signPlaneMat = new THREE.MeshBasicMaterial({ map: numTex });
  const signHousing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.78, 1.24), trimMat);
  signHousing.position.set(0, 3.3, 0);
  const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.68), signPlaneMat);
  frontSign.position.set(0, 3.3, 0.63);
  const backSign = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.68), signPlaneMat);
  backSign.position.set(0, 3.3, -0.63);
  backSign.rotation.y = Math.PI;
  group.add(signHousing, frontSign, backSign);

  // Visible Horizontal Guide Rail mounted behind the frame (carries the hydraulic arm)
  const guideRail = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.24, 0.24), trimMat);
  guideRail.position.set(1.2, 1.55, -1.35);
  const railAccent = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.08, 0.26), yellowMat);
  railAccent.position.set(1.2, 1.55, -1.35);
  group.add(guideRail, railAccent);

  // Articulated Hydraulic Carriage + Piston Arm Mechanism
  const pistonCarriage = new THREE.Group();
  pistonCarriage.position.set(0, 1.55, -1.35);

  // Heavy hydraulic motor block riding on the rail
  const motorBlock = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.52), steelMat);
  const motorStripe = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.54), yellowMat);
  motorStripe.position.y = 0.16;
  // Hydraulic cylinder sleeve pointing forward (+Z) toward the vault door
  const cylinderSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.65, 12), trimMat);
  cylinderSleeve.rotation.x = Math.PI / 2;
  cylinderSleeve.position.set(0, 0, 0.35);
  // Chrome telescoping piston rod extending from cylinder to door back hub
  const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.0, 10), chromeMat);
  pistonRod.rotation.x = Math.PI / 2;
  pistonRod.position.set(0, 0, 0.72);
  // Articulated elbow/coupler bracket
  const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.24), yellowMat);
  coupler.position.set(0, 0, 0.08);
  pistonCarriage.add(motorBlock, motorStripe, cylinderSleeve, pistonRod, coupler);
  group.add(pistonCarriage);

  // Retract & Roll Door Assembly
  const retractStage = new THREE.Group();
  retractStage.position.set(0, 1.55, 0);

  const gearPivot = new THREE.Group();

  // Main circular Iron/Lead armored cylinder
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.48, 1.48, 0.52, 24),
    new THREE.MeshBasicMaterial({ color: 0x475569 })
  );
  disc.rotation.x = Math.PI / 2;
  gearPivot.add(disc);

  // Yellow Vault trim ring
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.18, 0.55, 24),
    yellowMat
  );
  ring.rotation.x = Math.PI / 2;
  gearPivot.add(ring);

  // Dark metallic hub body
  const hubBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.84, 0.6, 20),
    trimMat
  );
  hubBody.rotation.x = Math.PI / 2;
  gearPivot.add(hubBody);

  // 100% UPRIGHT Numbered Emblem Circles on BOTH Front (+Z) and Back (-Z)!
  const frontEmblem = new THREE.Mesh(new THREE.CircleGeometry(0.78, 24), signPlaneMat);
  frontEmblem.position.set(0, 0, 0.31);
  const backEmblem = new THREE.Mesh(new THREE.CircleGeometry(0.78, 24), signPlaneMat);
  backEmblem.position.set(0, 0, -0.31);
  backEmblem.rotation.y = Math.PI;
  gearPivot.add(frontEmblem, backEmblem);

  // 10 beveled gear cogs around perimeter
  const toothGeo = new THREE.BoxGeometry(0.38, 0.34, 0.48);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, steelMat);
    tooth.position.set(Math.cos(a) * 1.54, Math.sin(a) * 1.54, 0);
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
  // Phase 2 (0.35 -> 1.0): Carriage slides & door rolls right (+X)
  const rollT = p <= 0.35 ? 0 : (p - 0.35) / 0.65;

  const doorZ = -retractT * 0.88;
  const slideX = rollT * 2.85;

  door.retractStage.position.z = doorZ;
  door.gearPivot.position.x = slideX;
  // Keep number 100% upright when closed (rollT = 0); gently roll while sliding open
  door.gearPivot.rotation.z = -rollT * Math.PI * 1.15;

  // Move hydraulic carriage in sync with door's +X slide and retract piston rod length!
  door.pistonCarriage.position.x = slideX;
  const rodLen = Math.max(0.22, 1.12 - retractT * 0.85);
  door.pistonRod.scale.y = rodLen;
  door.pistonRod.position.z = 0.25 + rodLen * 0.5;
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
