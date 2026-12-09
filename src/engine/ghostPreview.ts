import * as THREE from 'three';
import { FurnitureId, HotbarItem, StructureId } from '../types';
import { createFurnitureMesh } from '../mods/furniture';
import { getStructureFootprint } from '../world/structures';

function disposeGroup(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else mesh.material.dispose();
    }
  });
}

/**
 * Real-time semi-transparent Ghost Preview (Sombra guía de ubicación)
 * for Furniture, Consoles, and Complete Buildings:
 * - Shows exact footprint, size, and front-facing orientation arrow
 * - Tints green/cyan when placement space is free, or red when obstructed
 * - Reuses cached Three.js meshes per equipped item for 60 FPS on Android
 */
export class GhostPreviewManager {
  public readonly group = new THREE.Group();
  private currentKey = '';
  private fillMaterials: THREE.MeshBasicMaterial[] = [];
  private wireMaterials: THREE.LineBasicMaterial[] = [];

  constructor() {
    this.group.visible = false;
  }

  private clearCurrent() {
    while (this.group.children.length > 0) {
      const c = this.group.children[0];
      this.group.remove(c);
      disposeGroup(c);
    }
    this.fillMaterials = [];
    this.wireMaterials = [];
    this.currentKey = '';
  }

  private ensureVisual(item: HotbarItem) {
    const key = `${item.kind}:${item.id}`;
    if (key === this.currentKey) return;
    this.clearCurrent();
    this.currentKey = key;

    const fillMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const arrowMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const wireMat = new THREE.LineBasicMaterial({
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0.92,
    });
    this.fillMaterials.push(fillMat);
    this.wireMaterials.push(wireMat);

    if (item.kind === 'furniture') {
      const fMesh = createFurnitureMesh(item.id as FurnitureId);
      // Convert cloned furniture meshes into crisp semi-transparent ghost materials
      fMesh.traverse((child) => {
        const m = child as THREE.Mesh;
        if (m.isMesh && m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
          m.material = fillMat;
        }
      });
      this.group.add(fMesh);

      // Ground block pad & outline
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), fillMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.y = 0.04;
      this.group.add(pad);

      const outline = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.06, 1.06, 1.06)),
        wireMat
      );
      outline.position.y = 0.53;
      this.group.add(outline);

      // Front orientation arrow (+Z)
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 3), arrowMat);
      arrow.rotation.x = Math.PI / 2;
      arrow.position.set(0, 0.14, 0.92);
      this.group.add(arrow);
      return;
    }

    if (item.kind === 'structure') {
      const fp = getStructureFootprint(item.id as StructureId);
      const w = fp.maxX - fp.minX + 1;
      const h = fp.maxY - fp.minY + 1;
      const d = fp.maxZ - fp.minZ + 1;
      const cx = (fp.minX + fp.maxX) / 2;
      const cy = fp.minY + h / 2;
      const cz = (fp.minZ + fp.maxZ) / 2;

      // Semi-transparent volume silhouette
      const boxGeo = new THREE.BoxGeometry(w, h, d);
      const vol = new THREE.Mesh(boxGeo, fillMat);
      vol.position.set(cx, cy, cz);
      this.group.add(vol);

      // Ground footprint outline & full wireframe
      const wire = new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo), wireMat);
      wire.position.set(cx, cy, cz);
      this.group.add(wire);

      // Bright yellow FRONT indicator bar + directional arrow on the front (+Z) face!
      const frontZPos = fp.maxZ + 0.56;
      const frontBar = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(3.0, Math.max(1.2, w * 0.35)), 0.22, 0.14),
        arrowMat
      );
      frontBar.position.set(0, 0.16, frontZPos);
      this.group.add(frontBar);

      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.15, 3), arrowMat);
      arrow.rotation.x = Math.PI / 2;
      arrow.position.set(0, 0.25, frontZPos + 0.85);
      this.group.add(arrow);
    }
  }

  public update(
    item: HotbarItem | null,
    pos: THREE.Vector3 | null,
    rotSteps: 0 | 1 | 2 | 3,
    isClear: boolean
  ) {
    if (!item || !pos || (item.kind !== 'furniture' && item.kind !== 'structure')) {
      this.group.visible = false;
      return;
    }

    this.ensureVisual(item);
    this.group.visible = true;
    this.group.position.set(Math.floor(pos.x) + 0.5, Math.floor(pos.y), Math.floor(pos.z) + 0.5);
    this.group.rotation.set(0, rotSteps * (Math.PI / 2), 0);

    const fillColor = isClear ? 0x22c55e : 0xef4444;
    const wireColor = isClear ? 0x86efac : 0xfca5a5;
    for (const m of this.fillMaterials) m.color.setHex(fillColor);
    for (const m of this.wireMaterials) m.color.setHex(wireColor);
  }

  public hide() {
    this.group.visible = false;
  }

  public dispose() {
    this.clearCurrent();
  }
}
