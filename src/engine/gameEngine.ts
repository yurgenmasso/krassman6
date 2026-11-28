import * as THREE from 'three';
import {
  ArmorSet,
  ArmorSlot,
  ArmorTier,
  BlockId,
  CustomBlockDef,
  FurnitureId,
  HotbarItem,
  NpcId,
  NukeId,
  PlacedFurnitureRecord,
  PlacedNpcRecord,
  SaveDataV2,
  VehicleId,
} from '../types';
import { BLOCK_CATALOG, DEFAULT_HOTBAR } from '../data/catalog';
import { createVoxelAtlas, VoxelAtlasBundle } from './textures';
import { VoxelWorld, WATER_LEVEL, WORLD_X, WORLD_Z } from './voxelWorld';
import { createFurnitureMesh, FURNITURE_CATALOG, setLampLit } from '../mods/furniture';
import { createVehicleMesh, LiveVehicle, VEHICLE_CATALOG } from '../mods/vehicles';
import { NUKE_CATALOG, NukeSystem } from '../mods/nukes';
import { createNpcMesh, LiveNpc, NPC_CATALOG } from '../mods/npcs';
import { sfx } from '../audio/sfx';

const SAVE_KEY = 'krassman6_save_v2';

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else mesh.material.dispose();
    }
  });
}

export interface EngineSnapshot {
  coords: { x: number; y: number; z: number };
  daysPlayed: number;
  timeOfDay: number;
  isNight: boolean;
  rainEnabled: boolean;
  flying: boolean;
  inWater: boolean;
  sprinting: boolean;
  hotbar: HotbarItem[];
  activeSlot: number;
  activeVehicle: LiveVehicle | null;
  nearVehicle: LiveVehicle | null;
  screenFlashAlpha: number;
  armor: ArmorSet;
  completedChallenges: string[];
}

export interface EngineCallbacks {
  onSnapshot: (snap: EngineSnapshot) => void;
  onToast: (msg: string) => void;
}

export class KrassmanEngine {
  public readonly scene = new THREE.Scene();
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly atlas: VoxelAtlasBundle;
  public readonly world: VoxelWorld;

  // Player state
  public playerPos = new THREE.Vector3(28.5, 8, 32.5);
  public playerVel = new THREE.Vector3();
  public yaw = -Math.PI / 2; // facing toward the sandy beach & clean ocean
  public pitch = -0.1;
  public isGrounded = false;
  public flying = false;
  public inWater = false;
  private wasInWater = false;
  private bobPhase = 0;
  private bobOffset = 0;

  // Input state
  public input = {
    moveX: 0,
    moveZ: 0,
    up: false,
    down: false,
    sprint: false,
    nitro: false,
  };

  // Creative World State
  public daysPlayed = 1;
  public timeOfDay = 0.22; // bright morning/daylight
  public rainEnabled = false;
  public hotbar: HotbarItem[] = DEFAULT_HOTBAR.map((i) => ({ ...i }));
  public activeSlot = 0;
  public armor: ArmorSet = { casco: 'none', pechera: 'none', pantalon: 'none', botas: 'none' };
  public customBlocks: CustomBlockDef[] = [];
  public completedChallenges: string[] = [];
  public paused = false;

  // Entities
  private furnitureRecords: PlacedFurnitureRecord[] = [];
  private furnitureMeshes = new Map<string, THREE.Group>();
  private vehicles: LiveVehicle[] = [];
  public activeVehicle: LiveVehicle | null = null;
  private npcs: LiveNpc[] = [];
  private nukes: NukeSystem;

  // Visual helpers
  private highlightBox: THREE.LineSegments;
  private rainPoints: THREE.Points;
  private rainPositions: Float32Array;
  private clock = new THREE.Clock();
  private rafId = 0;
  private hudTimer = 0;
  private saveTimer = 0;
  private engineSoundTimer = 0;
  private lastUpTapTime = 0;

  constructor(private container: HTMLElement, private callbacks: EngineCallbacks) {
    this.camera = new THREE.PerspectiveCamera(
      68,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      220
    );

    // Maximum mobile 60 FPS configuration
    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // Procedural voxel texture atlas & AO chunked world
    this.atlas = createVoxelAtlas();
    this.world = new VoxelWorld(
      this.atlas.opaqueMaterial,
      this.atlas.transparentMaterial,
      this.atlas.emissiveMaterial
    );
    this.scene.add(this.world.group);

    // Wireframe block selector
    const boxGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.015, 1.015, 1.015));
    this.highlightBox = new THREE.LineSegments(
      boxGeo,
      new THREE.LineBasicMaterial({ color: 0xffffff })
    );
    this.highlightBox.visible = false;
    this.scene.add(this.highlightBox);

    // Pooled lightweight rain particle system (zero allocations per frame)
    const rainCount = 300;
    this.rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 34;
      this.rainPositions[i * 3 + 1] = Math.random() * 18;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 34;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.16,
      transparent: true,
      opacity: 0.72,
    });
    this.rainPoints = new THREE.Points(rainGeo, rainMat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    // Nuclear & TNT system
    this.nukes = new NukeSystem(this.scene, this.world, (msg) => this.callbacks.onToast(msg));

    this.updateAtmosphere();
    if (!this.loadSavedGame()) {
      this.placeOnGroundSpawn();
    }

    window.addEventListener('resize', this.handleResize);
    this.startLoop();
  }

  private handleResize = () => {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.setSize(w, h);
  };

  private placeOnGroundSpawn() {
    const sy = this.world.getSurfaceY(28, 32);
    this.playerPos.set(28.5, sy, 32.5);
    this.playerVel.set(0, 0, 0);
    this.yaw = -Math.PI / 2;
    this.pitch = -0.08;
    this.flying = false;
    this.isGrounded = true;
  }

  public createFreshWorld() {
    this.clearDynamicEntities();
    this.nukes.clearAll();
    this.world.resetTerrain();
    this.daysPlayed = 1;
    this.timeOfDay = 0.22;
    this.rainEnabled = false;
    this.rainPoints.visible = false;
    this.placeOnGroundSpawn();
    this.updateAtmosphere();
    this.saveProgress();
    this.callbacks.onToast('🌍 Nuevo mundo creativo listo');
    this.emitSnapshot();
  }

  public loadSavedGame(): boolean {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw) as SaveDataV2;
      if (data.version !== 2) return false;

      this.clearDynamicEntities();
      this.world.resetTerrain();

      if (Array.isArray(data.customBlocks)) {
        this.customBlocks = data.customBlocks;
        for (const cb of this.customBlocks) {
          this.atlas.updateCustomBlockTile(cb);
          BLOCK_CATALOG[cb.blockId].name = cb.name;
        }
      }

      if (Array.isArray(data.modifiedBlocks)) {
        this.world.applySavedModifications(data.modifiedBlocks);
      }

      this.daysPlayed = data.daysPlayed || 1;
      this.timeOfDay = typeof data.timeOfDay === 'number' ? data.timeOfDay : 0.22;
      this.rainEnabled = !!data.rainEnabled;
      this.rainPoints.visible = this.rainEnabled;
      if (Array.isArray(data.hotbar) && data.hotbar.length === 9) {
        this.hotbar = data.hotbar;
      }
      this.activeSlot = Math.max(0, Math.min(8, data.activeSlot || 0));
      if (data.armor) this.armor = data.armor;
      if (Array.isArray(data.completedChallenges)) this.completedChallenges = data.completedChallenges;

      if (data.playerPos) {
        this.playerPos.set(data.playerPos.x, data.playerPos.y, data.playerPos.z);
        this.yaw = data.playerPos.yaw;
        this.pitch = data.playerPos.pitch;
        this.flying = !!data.playerPos.flying;
      }

      if (Array.isArray(data.furniture)) {
        for (const f of data.furniture) this.restoreFurniture(f);
      }
      if (Array.isArray(data.npcs)) {
        for (const n of data.npcs) this.spawnNpcInternal(n.type, new THREE.Vector3(n.x, n.y, n.z), n.id);
      }

      this.updateAtmosphere();
      this.emitSnapshot();
      return true;
    } catch {
      return false;
    }
  }

  public saveProgress() {
    try {
      const save: SaveDataV2 = {
        version: 2,
        timestamp: Date.now(),
        daysPlayed: this.daysPlayed,
        timeOfDay: this.timeOfDay,
        rainEnabled: this.rainEnabled,
        playerPos: {
          x: this.playerPos.x,
          y: this.playerPos.y,
          z: this.playerPos.z,
          yaw: this.yaw,
          pitch: this.pitch,
          flying: this.flying,
        },
        hotbar: this.hotbar,
        activeSlot: this.activeSlot,
        armor: this.armor,
        customBlocks: this.customBlocks,
        completedChallenges: this.completedChallenges,
        modifiedBlocks: this.world.exportModifications(),
        furniture: this.furnitureRecords,
        npcs: this.npcs.map((n) => ({
          id: n.id,
          type: n.type,
          x: n.position.x,
          y: n.position.y,
          z: n.position.z,
        })),
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota issues
    }
  }

  private clearDynamicEntities() {
    for (const m of this.furnitureMeshes.values()) {
      this.scene.remove(m);
      disposeObject3D(m);
    }
    this.furnitureMeshes.clear();
    this.furnitureRecords = [];

    for (const v of this.vehicles) {
      this.scene.remove(v.mesh);
      disposeObject3D(v.mesh);
    }
    this.vehicles = [];
    this.activeVehicle = null;

    for (const n of this.npcs) {
      this.scene.remove(n.mesh);
      disposeObject3D(n.mesh);
    }
    this.npcs = [];
  }

  public selectHotbarSlot(index: number) {
    this.activeSlot = Math.max(0, Math.min(8, index));
    this.emitSnapshot();
  }

  public equipItemToActiveSlot(item: HotbarItem) {
    this.hotbar[this.activeSlot] = { ...item };
    this.saveProgress();
    this.emitSnapshot();
  }

  public setArmorPiece(slot: ArmorSlot, tier: ArmorTier) {
    this.armor[slot] = tier;
    this.saveProgress();
    this.emitSnapshot();
  }

  public saveCustomBlock(name: string, pixels: string[], slotIndex?: number): CustomBlockDef {
    const slot =
      slotIndex !== undefined
        ? Math.max(0, Math.min(7, slotIndex))
        : this.customBlocks.length < 8
        ? this.customBlocks.length
        : 7;
    const blockId = (BlockId.Custom1 + slot) as BlockId;
    const cleanName = name.trim() || `Mi Bloque ${slot + 1}`;
    const def: CustomBlockDef = { slot, blockId, name: cleanName, pixels: pixels.slice(0, 256) };

    const existingIdx = this.customBlocks.findIndex((b) => b.slot === slot);
    if (existingIdx >= 0) this.customBlocks[existingIdx] = def;
    else this.customBlocks.push(def);

    BLOCK_CATALOG[blockId].name = cleanName;
    this.atlas.updateCustomBlockTile(def);
    this.equipItemToActiveSlot({
      kind: 'block',
      id: String(blockId),
      name: cleanName,
      icon: '🎨',
      blockId,
    });
    this.saveProgress();
    this.callbacks.onToast(`🎨 ¡Bloque "${cleanName}" guardado!`);
    return def;
  }

  public toggleChallenge(id: string) {
    const idx = this.completedChallenges.indexOf(id);
    if (idx >= 0) {
      this.completedChallenges.splice(idx, 1);
    } else {
      this.completedChallenges.push(id);
      sfx.playStar();
    }
    this.saveProgress();
    this.emitSnapshot();
  }

  public setRainEnabled(enabled: boolean) {
    this.rainEnabled = enabled;
    this.rainPoints.visible = enabled;
    this.saveProgress();
    this.emitSnapshot();
  }

  public setTimePreset(time: number, label: string) {
    this.timeOfDay = time;
    this.updateAtmosphere();
    this.saveProgress();
    this.callbacks.onToast(`☀️ Hora cambiada a ${label}`);
    this.emitSnapshot();
  }

  public toggleFlight() {
    this.flying = !this.flying;
    this.playerVel.y = 0;
    this.callbacks.onToast(this.flying ? '🪽 Modo Vuelo Creativo activado' : '👟 Modo Caminar activado');
    this.emitSnapshot();
  }

  public handleUpButtonTap() {
    const now = performance.now();
    if (!this.activeVehicle && now - this.lastUpTapTime < 280) {
      this.toggleFlight();
      this.lastUpTapTime = 0;
    } else {
      this.lastUpTapTime = now;
    }
  }

  public lookBy(dx: number, dy: number) {
    this.yaw -= dx * 0.0052;
    this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch - dy * 0.0044));
  }

  private getLookDirection(): THREE.Vector3 {
    const dir = new THREE.Vector3(0, 0, -1);
    const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
    dir.applyEuler(euler).normalize();
    return dir;
  }

  /**
   * Primary use/place action: interacts with doors/beds/lamps first, or places active hotbar item.
   */
  public performUseOrPlace() {
    if (this.paused || this.activeVehicle) return;
    sfx.unlock();

    const eye = this.playerPos.clone().add(new THREE.Vector3(0, 1.55, 0));
    const dir = this.getLookDirection();
    const hit = this.world.raycast(eye, dir, 8.5);

    // 1. Check nearby interactive furniture (bed or lamp) along look ray
    const interactedFurniture = this.tryInteractFurniture(eye, dir);
    if (interactedFurniture) return;

    // 2. Check interactive door block
    if (hit && (hit.blockId === BlockId.DoorClosed || hit.blockId === BlockId.DoorOpen)) {
      const next = hit.blockId === BlockId.DoorClosed ? BlockId.DoorOpen : BlockId.DoorClosed;
      this.world.setBlock(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z, next);
      sfx.playDoor();
      return;
    }

    const item = this.hotbar[this.activeSlot];
    if (!item) return;

    if (item.kind === 'nuke') {
      const meta = NUKE_CATALOG[item.id as NukeId];
      if (!meta) return;
      if (meta.id === 'nuke_missile') {
        const start = this.playerPos.clone().add(new THREE.Vector3(0, 2.2, 0));
        const target = hit
          ? hit.blockPos.clone().addScalar(0.5)
          : this.playerPos.clone().addScaledVector(dir, 28);
        target.y = this.world.getSurfaceY(target.x, target.z);
        this.nukes.launchMissile(start, target, meta);
      } else {
        const pos = hit
          ? hit.placePos
          : new THREE.Vector3(
              Math.floor(this.playerPos.x + dir.x * 4),
              Math.floor(this.playerPos.y),
              Math.floor(this.playerPos.z + dir.z * 4)
            );
        this.nukes.armBombAt(pos, meta);
      }
      return;
    }

    if (item.kind === 'vehicle') {
      this.spawnVehicle(item.id as VehicleId, hit ? hit.placePos : null);
      return;
    }

    if (item.kind === 'npc') {
      const pos = hit
        ? new THREE.Vector3(hit.placePos.x + 0.5, hit.placePos.y, hit.placePos.z + 0.5)
        : this.playerPos.clone().addScaledVector(new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), 3);
      pos.y = this.world.getSurfaceY(pos.x, pos.z);
      this.spawnNpcInternal(item.id as NpcId, pos);
      sfx.playBuild();
      this.callbacks.onToast(`${NPC_CATALOG[item.id as NpcId].icon} ${NPC_CATALOG[item.id as NpcId].name} creado`);
      return;
    }

    if (!hit) return;

    if (item.kind === 'furniture') {
      const fId = item.id as FurnitureId;
      const rec: PlacedFurnitureRecord = {
        id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        type: fId,
        x: hit.placePos.x + 0.5,
        y: hit.placePos.y,
        z: hit.placePos.z + 0.5,
        rotY: this.yaw,
        lit: true,
      };
      this.restoreFurniture(rec);
      sfx.playBuild();
      this.callbacks.onToast(`${FURNITURE_CATALOG[fId].icon} ${FURNITURE_CATALOG[fId].name} colocado`);
      return;
    }

    if (item.kind === 'block' && item.blockId) {
      const p = hit.placePos;
      const distPlayer = Math.hypot(p.x + 0.5 - this.playerPos.x, p.z + 0.5 - this.playerPos.z);
      if (
        distPlayer < 0.72 &&
        p.y >= Math.floor(this.playerPos.y) &&
        p.y <= Math.floor(this.playerPos.y + 1.6)
      ) {
        return;
      }
      this.world.setBlock(p.x, p.y, p.z, item.blockId);
      sfx.playBuild();
    }
  }

  private tryInteractFurniture(eye: THREE.Vector3, dir: THREE.Vector3): boolean {
    for (const rec of this.furnitureRecords) {
      if (rec.type !== 'cama' && rec.type !== 'lampara') continue;
      const pos = new THREE.Vector3(rec.x, rec.y + 0.6, rec.z);
      const toObj = pos.clone().sub(eye);
      const dist = toObj.length();
      if (dist > 4.5) continue;
      if (toObj.normalize().dot(dir) > 0.92) {
        if (rec.type === 'cama') {
          if (this.isNight()) {
            this.timeOfDay = 0.14;
            this.daysPlayed++;
            this.updateAtmosphere();
            sfx.playStar();
            this.callbacks.onToast(`🛏️ ¡Dormiste bien! Amaneció el Día ${this.daysPlayed}`);
          } else {
            this.callbacks.onToast('🛏️ Solo puedes dormir cuando llegue la noche');
          }
          return true;
        }
        if (rec.type === 'lampara') {
          rec.lit = !rec.lit;
          const mesh = this.furnitureMeshes.get(rec.id);
          if (mesh) setLampLit(mesh, rec.lit);
          sfx.playButton();
          this.callbacks.onToast(rec.lit ? '💡 Lámpara encendida' : '💡 Lámpara apagada');
          return true;
        }
      }
    }
    return false;
  }

  public performBreak() {
    if (this.paused || this.activeVehicle) return;
    sfx.unlock();
    const eye = this.playerPos.clone().add(new THREE.Vector3(0, 1.55, 0));
    const dir = this.getLookDirection();

    // Check if aiming at a furniture piece to remove it
    for (let i = this.furnitureRecords.length - 1; i >= 0; i--) {
      const rec = this.furnitureRecords[i];
      const pos = new THREE.Vector3(rec.x, rec.y + 0.5, rec.z);
      const toObj = pos.clone().sub(eye);
      if (toObj.length() < 4.5 && toObj.normalize().dot(dir) > 0.93) {
        const mesh = this.furnitureMeshes.get(rec.id);
        if (mesh) {
          this.scene.remove(mesh);
          disposeObject3D(mesh);
          this.furnitureMeshes.delete(rec.id);
        }
        this.furnitureRecords.splice(i, 1);
        sfx.playBreak();
        return;
      }
    }

    const hit = this.world.raycast(eye, dir, 8.5);
    if (!hit) return;

    if (hit.blockId === BlockId.TNT) {
      this.nukes.armBombAt(hit.blockPos, NUKE_CATALOG.tnt);
      return;
    }
    if (hit.blockId === BlockId.SmallNuke) {
      this.nukes.armBombAt(hit.blockPos, NUKE_CATALOG.nuke_small);
      return;
    }
    if (hit.blockId === BlockId.MegaNuke) {
      this.nukes.armBombAt(hit.blockPos, NUKE_CATALOG.nuke_mega);
      return;
    }

    this.world.setBlock(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z, BlockId.Air);
    sfx.playBreak();
  }

  private spawnVehicle(vId: VehicleId, placePos: THREE.Vector3 | null) {
    const meta = VEHICLE_CATALOG[vId];
    let spawnPos: THREE.Vector3;

    if (meta.domain === 'water') {
      // Barco ONLY appears when player places it in water!
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const checkPos = this.playerPos.clone().addScaledVector(forward, 3.5);
      const targetInWater =
        this.world.isWater(checkPos.x, WATER_LEVEL, checkPos.z) ||
        this.world.isWater(this.playerPos.x, WATER_LEVEL, this.playerPos.z);

      if (!targetInWater) {
        this.callbacks.onToast('⛵ Acércate al agua o al océano para colocar el barco');
        return;
      }
      const bx = this.world.isWater(checkPos.x, WATER_LEVEL, checkPos.z) ? checkPos.x : this.playerPos.x;
      const bz = this.world.isWater(checkPos.x, WATER_LEVEL, checkPos.z) ? checkPos.z : this.playerPos.z;
      spawnPos = new THREE.Vector3(bx, WATER_LEVEL + 0.35, bz);
    } else if (placePos) {
      spawnPos = new THREE.Vector3(placePos.x + 0.5, placePos.y + 0.1, placePos.z + 0.5);
    } else {
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const p = this.playerPos.clone().addScaledVector(forward, 4);
      spawnPos = new THREE.Vector3(p.x, this.world.getSurfaceY(p.x, p.z) + 0.1, p.z);
    }

    const mesh = createVehicleMesh(vId);
    mesh.position.copy(spawnPos);
    mesh.rotation.y = this.yaw;
    this.scene.add(mesh);

    const v: LiveVehicle = {
      id: `v_${Date.now()}`,
      type: vId,
      meta,
      mesh,
      position: spawnPos,
      yaw: this.yaw,
      speed: 0,
      nitroActive: false,
      nitroEnergy: 100,
    };
    this.vehicles.push(v);
    this.activeVehicle = v;
    sfx.playBuild();
    this.callbacks.onToast(`${meta.icon} ¡Subiste a ${meta.name}!`);
    this.emitSnapshot();
  }

  public toggleVehicleMount() {
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      this.activeVehicle = null;
      const exitX = Math.max(2, Math.min(WORLD_X - 2, v.position.x + 2));
      const exitZ = Math.max(2, Math.min(WORLD_Z - 2, v.position.z));
      this.playerPos.set(exitX, this.world.getSurfaceY(exitX, exitZ) + 0.2, exitZ);
      this.playerVel.set(0, 0, 0);
      this.callbacks.onToast('Saliste del vehículo');
      this.emitSnapshot();
      return;
    }

    const near = this.findNearestVehicle(6.5);
    if (near) {
      this.activeVehicle = near;
      this.callbacks.onToast(`${near.meta.icon} Conduciendo ${near.meta.name}`);
      this.emitSnapshot();
    }
  }

  private findNearestVehicle(maxDist: number): LiveVehicle | null {
    let best: LiveVehicle | null = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      const d = v.position.distanceTo(this.playerPos);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private restoreFurniture(rec: PlacedFurnitureRecord) {
    const mesh = createFurnitureMesh(rec.type, rec.lit ?? true);
    mesh.position.set(rec.x, rec.y, rec.z);
    mesh.rotation.y = rec.rotY;
    this.scene.add(mesh);
    this.furnitureMeshes.set(rec.id, mesh);
    this.furnitureRecords.push(rec);
  }

  private spawnNpcInternal(type: NpcId, pos: THREE.Vector3, id?: string) {
    if (this.npcs.length >= 32) return;
    const mesh = createNpcMesh(type);
    mesh.position.copy(pos);
    this.scene.add(mesh);
    this.npcs.push({
      id: id || `npc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type,
      meta: NPC_CATALOG[type],
      mesh,
      position: pos.clone(),
      targetPos: pos.clone(),
      waitTimer: 1 + Math.random() * 2,
      hp: 100,
      attackCooldown: 0,
    });
  }

  public isNight(): boolean {
    return this.timeOfDay > 0.56 && this.timeOfDay < 0.94;
  }

  private updateAtmosphere() {
    // 0.0=dawn, 0.25=noon, 0.5=sunset, 0.75=midnight
    const sunAngle = this.timeOfDay * Math.PI * 2;
    const dayFactor = Math.max(0, Math.min(1, Math.sin(sunAngle) * 0.85 + 0.5));

    const daySky = new THREE.Color(this.rainEnabled ? 0x64748b : 0x7dd3fc);
    const nightSky = new THREE.Color(0x0f172a);
    const sunsetSky = new THREE.Color(0xf97316);

    const sky = nightSky.clone().lerp(daySky, dayFactor);
    if (Math.abs(this.timeOfDay - 0.5) < 0.07 || Math.abs(this.timeOfDay - 0.02) < 0.05) {
      sky.lerp(sunsetSky, 0.35);
    }

    this.scene.background = sky;
    if (!this.scene.fog) {
      this.scene.fog = new THREE.Fog(sky.getHex(), 42, 138);
    } else {
      (this.scene.fog as THREE.Fog).color.copy(sky);
    }

    // Subtle day/night brightness tint on terrain while keeping emissive lanterns bright!
    const lightLevel = 0.42 + dayFactor * 0.58;
    this.atlas.opaqueMaterial.color.setRGB(lightLevel, lightLevel, Math.min(1, lightLevel + 0.04));
    this.atlas.transparentMaterial.color.setRGB(lightLevel, lightLevel, Math.min(1, lightLevel + 0.05));
    this.atlas.emissiveMaterial.color.setRGB(1, 1, 1);
  }

  private startLoop() {
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      const rawDt = this.clock.getDelta();
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      if (!this.paused) {
        // Slow natural day/night cycle (~4 minutes per full day)
        const prevTime = this.timeOfDay;
        this.timeOfDay = (this.timeOfDay + dt / 240) % 1;
        if (this.timeOfDay < prevTime) {
          this.daysPlayed++;
        }
        this.updateAtmosphere();

        this.updatePlayerOrVehicle(dt);
        this.updateNpcs(dt);
        this.nukes.update(dt);
        if (this.rainEnabled) this.updateRain(dt);

        this.saveTimer += dt;
        if (this.saveTimer >= 12) {
          this.saveTimer = 0;
          this.saveProgress();
        }
      }

      this.updateCameraAndHighlight();
      this.renderer.render(this.scene, this.camera);

      this.hudTimer += dt;
      if (this.hudTimer >= 0.12) {
        this.hudTimer = 0;
        this.emitSnapshot();
      }
    };
    tick();
  }

  private updateRain(dt: number) {
    const posAttr = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i + 1] -= 22 * dt;
      if (arr[i + 1] < -2) {
        arr[i] = (Math.random() - 0.5) * 34;
        arr[i + 1] = 16 + Math.random() * 4;
        arr[i + 2] = (Math.random() - 0.5) * 34;
      }
    }
    posAttr.needsUpdate = true;
    this.rainPoints.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
  }

  private updatePlayerOrVehicle(dt: number) {
    if (this.activeVehicle) {
      this.updateVehicleControl(this.activeVehicle, dt);
      return;
    }

    const baseSpeed = this.input.sprint ? 11.4 : 6.8;
    const speed = this.flying ? baseSpeed * 1.35 : this.inWater ? 5.2 : baseSpeed;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const move = new THREE.Vector3()
      .addScaledVector(forward, -this.input.moveZ)
      .addScaledVector(right, this.input.moveX);
    if (move.lengthSq() > 1) move.normalize();

    const prevX = this.playerPos.x;
    const prevZ = this.playerPos.z;

    this.inWater =
      this.world.isWater(this.playerPos.x, this.playerPos.y + 0.25, this.playerPos.z) ||
      this.world.isWater(this.playerPos.x, this.playerPos.y + 1.05, this.playerPos.z);

    if (this.inWater && !this.wasInWater) {
      sfx.playSplash();
    }
    this.wasInWater = this.inWater;

    // Horizontal movement with AUTO-STEP (1-block climb on land AND out of pools/shores!)
    const tryMoveAxis = (axis: 'x' | 'z', delta: number) => {
      if (Math.abs(delta) < 1e-6) return;
      const nx =
        axis === 'x'
          ? Math.max(1.5, Math.min(WORLD_X - 1.5, this.playerPos.x + delta))
          : this.playerPos.x;
      const nz =
        axis === 'z'
          ? Math.max(1.5, Math.min(WORLD_Z - 1.5, this.playerPos.z + delta))
          : this.playerPos.z;

      if (!this.collidesBodyAt(nx, this.playerPos.y, nz)) {
        this.playerPos.x = nx;
        this.playerPos.z = nz;
        return;
      }

      // Auto-step up 1-block ledge (walking on land OR swimming out of a pool/shore!)
      const stepY = Math.floor(this.playerPos.y) + 1.01;
      const canClimb = this.isGrounded || this.inWater || this.flying;
      if (
        canClimb &&
        stepY - this.playerPos.y <= 1.2 &&
        !this.collidesBodyAt(nx, stepY, nz) &&
        !this.collidesHeadAt(nx, stepY + 1.65, nz)
      ) {
        this.playerPos.x = nx;
        this.playerPos.z = nz;
        this.playerPos.y = stepY;
        this.playerVel.y = 0;
        this.isGrounded = !this.flying;
      }
    };

    tryMoveAxis('x', move.x * speed * dt);
    tryMoveAxis('z', move.z * speed * dt);

    const horizSpeed = dt > 0 ? Math.hypot(this.playerPos.x - prevX, this.playerPos.z - prevZ) / dt : 0;

    // Vertical physics: Creative Flight / Swimming / Rock-steady Grounded
    const GROUND_EPS = 0.04;
    const floorTop = this.getFloorTopAt(this.playerPos.x, this.playerPos.y, this.playerPos.z, GROUND_EPS);

    if (this.flying) {
      this.isGrounded = false;
      const vy = (this.input.up ? 9.5 : 0) - (this.input.down ? 9.5 : 0);
      const nextY = Math.max(1.5, Math.min(26.5, this.playerPos.y + vy * dt));
      if (vy < 0 && this.hasFloorContact(this.playerPos.x, nextY, this.playerPos.z)) {
        this.playerPos.y = Math.floor(nextY) + 1;
        this.flying = false;
        this.isGrounded = true;
      } else {
        this.playerPos.y = nextY;
      }
      this.playerVel.y = 0;
    } else if (this.inWater) {
      // Smooth swimming + buoyancy + effortless exit when holding Up/Jump
      this.isGrounded = false;
      if (this.input.up) {
        this.playerVel.y = 5.4;
      } else if (this.input.down) {
        this.playerVel.y = -4.2;
      } else {
        // Gentle float near water surface
        const surfaceTarget = WATER_LEVEL - 0.15;
        this.playerVel.y = this.playerPos.y < surfaceTarget ? 1.8 : -1.2;
      }
      const nextY = this.playerPos.y + this.playerVel.y * dt;
      if (this.playerVel.y < 0 && this.hasFloorContact(this.playerPos.x, nextY, this.playerPos.z)) {
        this.playerPos.y = Math.floor(nextY) + 1;
        this.playerVel.y = 0;
      } else {
        this.playerPos.y = Math.max(1.5, nextY);
      }
    } else if (
      floorTop !== null &&
      this.playerVel.y <= 0 &&
      Math.abs(this.playerPos.y - floorTop) <= GROUND_EPS + 0.02
    ) {
      // Firmly grounded: zero vertical velocity, exact floor snap, ZERO bounce
      this.playerPos.y = floorTop;
      this.playerVel.y = 0;
      this.isGrounded = true;
      if (this.input.up) {
        this.playerVel.y = 8.0;
        this.isGrounded = false;
      }
    } else {
      this.isGrounded = false;
      this.playerVel.y = Math.max(-24, this.playerVel.y - 20 * dt);
      const nextY = this.playerPos.y + this.playerVel.y * dt;
      if (this.playerVel.y < 0 && this.hasFloorContact(this.playerPos.x, nextY, this.playerPos.z)) {
        this.playerPos.y = Math.floor(nextY) + 1;
        this.playerVel.y = 0;
        this.isGrounded = true;
      } else if (this.playerVel.y > 0 && this.collidesHeadAt(this.playerPos.x, nextY + 1.72, this.playerPos.z)) {
        this.playerVel.y = 0;
      } else {
        this.playerPos.y = Math.max(1.5, nextY);
      }
    }

    // Smooth walk head-bobbing ONLY when moving on ground (> 0.05)
    if (this.isGrounded && !this.flying && horizSpeed > 0.05) {
      this.bobPhase += dt * (this.input.sprint ? 12.5 : 9.2);
      const targetBob = Math.sin(this.bobPhase) * 0.04;
      this.bobOffset += (targetBob - this.bobOffset) * Math.min(1, dt * 14);
    } else {
      this.bobOffset += (0 - this.bobOffset) * Math.min(1, dt * 14);
      if (Math.abs(this.bobOffset) < 0.0005) this.bobOffset = 0;
    }
  }

  private getFloorTopAt(x: number, y: number, z: number, eps: number): number | null {
    const r = 0.28;
    const blockY = Math.floor(y - eps);
    for (const dx of [-r, r]) {
      for (const dz of [-r, r]) {
        if (this.world.isSolid(x + dx, blockY, z + dz)) return blockY + 1;
      }
    }
    return null;
  }

  private hasFloorContact(x: number, y: number, z: number): boolean {
    const r = 0.28;
    const blockY = Math.floor(y);
    for (const dx of [-r, r]) {
      for (const dz of [-r, r]) {
        if (this.world.isSolid(x + dx, blockY, z + dz)) return true;
      }
    }
    return false;
  }

  private collidesBodyAt(x: number, y: number, z: number): boolean {
    const r = 0.28;
    for (const dx of [-r, r]) {
      for (const dz of [-r, r]) {
        if (this.world.isSolid(x + dx, y + 0.15, z + dz)) return true;
        if (this.world.isSolid(x + dx, y + 1.45, z + dz)) return true;
      }
    }
    return false;
  }

  private collidesHeadAt(x: number, y: number, z: number): boolean {
    const r = 0.28;
    for (const dx of [-r, r]) {
      for (const dz of [-r, r]) {
        if (this.world.isSolid(x + dx, y, z + dz)) return true;
      }
    }
    return false;
  }

  private updateVehicleControl(v: LiveVehicle, dt: number) {
    v.yaw -= this.input.moveX * 2.15 * dt;
    this.yaw = v.yaw;

    const throttle = -this.input.moveZ;
    const nitroOn =
      (this.input.nitro || this.input.sprint) &&
      v.meta.hasNitro &&
      v.nitroEnergy > 2 &&
      Math.abs(throttle) > 0.1;

    if (nitroOn && !v.nitroActive) sfx.playNitro();
    v.nitroActive = nitroOn;
    if (nitroOn) v.nitroEnergy = Math.max(0, v.nitroEnergy - 30 * dt);
    else v.nitroEnergy = Math.min(100, v.nitroEnergy + 15 * dt);

    const maxSpd = v.meta.speed * (nitroOn ? v.meta.nitroMultiplier : 1);
    v.speed += (throttle * maxSpd - v.speed) * Math.min(1, dt * 4.5);

    const forward = new THREE.Vector3(-Math.sin(v.yaw), 0, -Math.cos(v.yaw));
    const nx = Math.max(2, Math.min(WORLD_X - 2, v.position.x + forward.x * v.speed * dt));
    const nz = Math.max(2, Math.min(WORLD_Z - 2, v.position.z + forward.z * v.speed * dt));

    if (v.meta.domain === 'water') {
      if (this.world.isWater(nx, WATER_LEVEL, nz)) {
        v.position.x = nx;
        v.position.z = nz;
      }
      v.position.y = WATER_LEVEL + 0.35 + Math.sin(performance.now() * 0.004) * 0.06;
    } else if (v.meta.domain === 'land') {
      const sy = this.world.getSurfaceY(nx, nz);
      const isWaterTile = this.world.isWater(nx, sy - 1, nz);
      if (!isWaterTile && Math.abs(sy - v.position.y) <= 2.1) {
        v.position.x = nx;
        v.position.z = nz;
        v.position.y += (sy - v.position.y) * Math.min(1, dt * 10);
      } else {
        v.speed *= 0.45;
      }
    } else {
      // Pilotable Airplane: takeoff, climb, descend, turn over the ocean!
      v.position.x = nx;
      v.position.z = nz;
      const climb = (this.input.up ? 1 : 0) - (this.input.down ? 1 : 0);
      const minY = this.world.getSurfaceY(nx, nz) + 0.5;
      v.position.y = Math.max(minY, Math.min(26, v.position.y + climb * 9.5 * dt));
    }

    v.mesh.position.copy(v.position);
    v.mesh.rotation.y = v.yaw;
    this.playerPos.copy(v.position);

    if (Math.abs(v.speed) > 1.8) {
      this.engineSoundTimer += dt;
      if (this.engineSoundTimer >= 0.2) {
        this.engineSoundTimer = 0;
        sfx.playEnginePulse(Math.min(1, Math.abs(v.speed) / v.meta.speed), v.meta.domain === 'air');
      }
    }
  }

  private updateNpcs(dt: number) {
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const n = this.npcs[i];
      if (n.hp <= 0) {
        this.scene.remove(n.mesh);
        disposeObject3D(n.mesh);
        this.npcs.splice(i, 1);
        continue;
      }
      n.attackCooldown = Math.max(0, n.attackCooldown - dt);

      // Warriors ONLY fight opposing warriors if the player spawned both!
      if (n.meta.role !== 'aldeano') {
        const enemyRole = n.meta.role === 'guerrero_aliado' ? 'guerrero_enemigo' : 'guerrero_aliado';
        let nearest: LiveNpc | null = null;
        let bestD = 18;
        for (const other of this.npcs) {
          if (other.meta.role !== enemyRole || other.hp <= 0) continue;
          const d = other.position.distanceTo(n.position);
          if (d < bestD) {
            bestD = d;
            nearest = other;
          }
        }
        if (nearest) {
          if (bestD <= 2.2) {
            n.mesh.lookAt(nearest.position.x, n.position.y, nearest.position.z);
            if (n.attackCooldown <= 0) {
              n.attackCooldown = 0.85;
              nearest.hp -= 22;
            }
          } else {
            this.walkNpcToward(n, nearest.position, 3.6, dt);
          }
          continue;
        }
      }

      // Peaceful villagers (and idle warriors) stroll gently and explore buildings!
      n.waitTimer -= dt;
      const distGoal = Math.hypot(n.targetPos.x - n.position.x, n.targetPos.z - n.position.z);
      if (distGoal < 0.7 || n.waitTimer <= 0) {
        n.waitTimer = 3.5 + Math.random() * 4;
        const rx = Math.max(4, Math.min(46, n.position.x + (Math.random() - 0.5) * 12));
        const rz = Math.max(4, Math.min(WORLD_Z - 4, n.position.z + (Math.random() - 0.5) * 12));
        n.targetPos.set(rx, this.world.getSurfaceY(rx, rz), rz);
      } else {
        this.walkNpcToward(n, n.targetPos, 1.85, dt);
      }
    }
  }

  private walkNpcToward(n: LiveNpc, goal: THREE.Vector3, speed: number, dt: number) {
    const dx = goal.x - n.position.x;
    const dz = goal.z - n.position.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.1) return;
    const nx = Math.max(2, Math.min(WORLD_X - 2, n.position.x + (dx / len) * speed * dt));
    const nz = Math.max(2, Math.min(WORLD_Z - 2, n.position.z + (dz / len) * speed * dt));
    const sy = this.world.getSurfaceY(nx, nz);
    // Villagers avoid walking into deep ocean
    if (this.world.isWater(nx, sy - 1, nz)) {
      n.waitTimer = 0;
      return;
    }
    n.position.set(nx, sy, nz);
    n.mesh.position.copy(n.position);
    n.mesh.lookAt(goal.x, n.position.y, goal.z);
  }

  private updateCameraAndHighlight() {
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      const dist = v.meta.domain === 'air' ? 9.5 : 7.2;
      const height = v.meta.domain === 'air' ? 4.0 : 3.5;
      const behind = new THREE.Vector3(Math.sin(v.yaw) * dist, height, Math.cos(v.yaw) * dist);
      this.camera.position.copy(v.position).add(behind);
      this.camera.lookAt(v.position.x, v.position.y + 1.2, v.position.z);
      this.highlightBox.visible = false;
      return;
    }

    const crouchOffset = this.input.down && !this.flying && !this.inWater ? -0.32 : 0;
    this.camera.position.set(
      this.playerPos.x,
      this.playerPos.y + 1.55 + crouchOffset + this.bobOffset,
      this.playerPos.z
    );
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    const hit = this.world.raycast(this.camera.position, this.getLookDirection(), 8.5);
    if (hit) {
      this.highlightBox.visible = true;
      this.highlightBox.position.set(hit.blockPos.x + 0.5, hit.blockPos.y + 0.5, hit.blockPos.z + 0.5);
    } else {
      this.highlightBox.visible = false;
    }
  }

  public emitSnapshot() {
    this.callbacks.onSnapshot({
      coords: {
        x: Math.floor(this.playerPos.x),
        y: Math.floor(this.playerPos.y),
        z: Math.floor(this.playerPos.z),
      },
      daysPlayed: this.daysPlayed,
      timeOfDay: this.timeOfDay,
      isNight: this.isNight(),
      rainEnabled: this.rainEnabled,
      flying: this.flying,
      inWater: this.inWater,
      sprinting: this.input.sprint,
      hotbar: this.hotbar,
      activeSlot: this.activeSlot,
      activeVehicle: this.activeVehicle,
      nearVehicle: this.activeVehicle ? null : this.findNearestVehicle(6.5),
      screenFlashAlpha: this.nukes.screenFlashAlpha,
      armor: { ...this.armor },
      completedChallenges: [...this.completedChallenges],
    });
  }

  public dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
  }
}
