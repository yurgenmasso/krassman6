import * as THREE from 'three';
import { PlacedVaultDoorRecord } from '../types';

export interface LiveVaultDoor {
  record: PlacedVaultDoorRecord;
  group: THREE.Group;
  gearPivot: THREE.Group;
  openProgress: number; // 0 = closed, 1 = rolled open
}

/**
 * Circular armored Vault Gear Door (original yellow/steel post-apocalyptic design).
 * Rolls & slides open smoothly along X when toggled!
 */
export function createVaultDoor(record: PlacedVaultDoorRecord): LiveVaultDoor {
  const group = new THREE.Group();
  group.position.set(record.x, record.y, record.z);
  group.rotation.y = record.rotY;

  const gearPivot = new THREE.Group();
  gearPivot.position.set(0, 1.5, 0);

  // Main armored circular steel disc (rotated so flat face is along Z)
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.45, 0.46, 16),
    new THREE.MeshBasicMaterial({ color: 0x475569 })
  );
  disc.rotation.x = Math.PI / 2;
  gearPivot.add(disc);

  // Yellow hazard ring
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.12, 0.5, 16),
    new THREE.MeshBasicMaterial({ color: 0xeab308 })
  );
  ring.rotation.x = Math.PI / 2;
  gearPivot.add(ring);

  // Inner dark metallic hub
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 0.54, 12),
    new THREE.MeshBasicMaterial({ color: 0x1e293b })
  );
  hub.rotation.x = Math.PI / 2;
  gearPivot.add(hub);

  // 8 Armored Gear Teeth around circumference
  const toothGeo = new THREE.BoxGeometry(0.42, 0.36, 0.44);
  const toothMat = new THREE.MeshBasicMaterial({ color: 0x64748b });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, toothMat);
    tooth.position.set(Math.cos(a) * 1.52, Math.sin(a) * 1.52, 0);
    tooth.rotation.z = a;
    gearPivot.add(tooth);
  }

  group.add(gearPivot);

  const initialProgress = record.open ? 1 : 0;
  gearPivot.position.x = initialProgress * 2.5;
  gearPivot.rotation.z = -initialProgress * Math.PI * 1.1;

  return {
    record,
    group,
    gearPivot,
    openProgress: initialProgress,
  };
}

export function updateVaultDoor(door: LiveVaultDoor, dt: number) {
  const target = door.record.open ? 1 : 0;
  if (Math.abs(door.openProgress - target) < 0.005) {
    door.openProgress = target;
  } else {
    const dir = target > door.openProgress ? 1 : -1;
    door.openProgress = Math.max(0, Math.min(1, door.openProgress + dir * dt * 1.25));
  }
  door.gearPivot.position.x = door.openProgress * 2.55;
  door.gearPivot.rotation.z = -door.openProgress * Math.PI * 1.15;
}
