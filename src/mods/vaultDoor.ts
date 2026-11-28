import * as THREE from 'three';
import { PlacedVaultDoorRecord } from '../types';

export interface LiveVaultDoor {
  record: PlacedVaultDoorRecord;
  group: THREE.Group;
  retractStage: THREE.Group; // Stage 1: recedes inward (-Z)
  gearPivot: THREE.Group;    // Stage 2: rolls & translates right (+X)
  openProgress: number;      // 0 = sealed closed, 1 = fully open
  readonly blocksRadiation: boolean;
  readonly blocksShockwave: boolean;
}

function createVaultNumberTexture(vaultNum: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(32, 32, 27, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(vaultNum), 32, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Fallout-4-inspired Numbered Armored Gear Vault Door (Iron & Lead):
 * - Opening Stage 1 (0.00 -> 0.35): Recedes backward inward (-Z)
 * - Opening Stage 2 (0.35 -> 1.00): Rolls & rotates right (+X) inside the shelter
 * - Closing performs the exact reverse motion.
 */
export function createVaultDoor(record: PlacedVaultDoorRecord): LiveVaultDoor {
  const group = new THREE.Group();
  group.position.set(record.x, record.y, record.z);
  group.rotation.y = record.rotY;

  // Heavy Iron & Lead outer frame + Overhead Vault Number Sign
  const frameMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.3, 0.7), frameMat);
  leftPillar.position.set(-1.65, 1.65, 0);
  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.3, 0.7), frameMat);
  rightPillar.position.set(1.65, 1.65, 0);
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.55, 0.75), frameMat);
  topBeam.position.set(0, 3.35, 0);
  group.add(leftPillar, rightPillar, topBeam);

  const numTex = createVaultNumberTexture(record.vaultNumber || 111);
  const signMat = new THREE.MeshBasicMaterial({ map: numTex });
  const topSign = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.7, 0.8), signMat);
  topSign.position.set(0, 3.45, 0);
  group.add(topSign);

  const retractStage = new THREE.Group();
  retractStage.position.set(0, 1.55, 0);

  const gearPivot = new THREE.Group();

  // Main circular Iron/Lead armored cylinder
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.45, 0.48, 20),
    new THREE.MeshBasicMaterial({ color: 0x475569 })
  );
  disc.rotation.x = Math.PI / 2;
  gearPivot.add(disc);

  // Yellow Vault trim ring
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.16, 0.51, 20),
    new THREE.MeshBasicMaterial({ color: 0xeab308 })
  );
  ring.rotation.x = Math.PI / 2;
  gearPivot.add(ring);

  // Center numbered emblem hub
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 0.56, 18),
    signMat
  );
  hub.rotation.x = Math.PI / 2;
  gearPivot.add(hub);

  // 10 beveled gear cogs
  const toothGeo = new THREE.BoxGeometry(0.38, 0.34, 0.44);
  const toothMat = new THREE.MeshBasicMaterial({ color: 0x64748b });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, toothMat);
    tooth.position.set(Math.cos(a) * 1.52, Math.sin(a) * 1.52, 0);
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
    openProgress: record.open ? 1 : 0,
    blocksRadiation: true,
    blocksShockwave: true,
  };
  applyVaultDoorTransform(door);
  return door;
}

function applyVaultDoorTransform(door: LiveVaultDoor) {
  const p = door.openProgress;
  // Phase 1 (0 -> 0.35): Recede backward inward (-Z)
  const retractT = Math.min(1, p / 0.35);
  // Phase 2 (0.35 -> 1.0): Roll & slide right (+X) inside the shelter
  const rollT = p <= 0.35 ? 0 : (p - 0.35) / 0.65;

  door.retractStage.position.z = -retractT * 0.92;
  door.gearPivot.position.x = rollT * 2.65;
  door.gearPivot.rotation.z = -rollT * Math.PI * 1.25;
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
