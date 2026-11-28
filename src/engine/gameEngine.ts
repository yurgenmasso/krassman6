import * as THREE from 'three';
import {
  ActiveStatusEffect,
  ArmorSet,
  ArmorSlot,
  ArmorTier,
  BlockId,
  CustomBlockDef,
  FurnitureId,
  GameSettings,
  HotbarItem,
  NpcId,
  NukeId,
  PlacedFurnitureRecord,
  PlacedNpcRecord,
  PlacedVaultDoorRecord,
  SaveData101,
  StatusEffectId,
  StructureId,
  ToolId,
  VehicleId,
} from '../types';
import { BLOCK_CATALOG, DEFAULT_HOTBAR } from '../data/catalog';
import { createVoxelAtlas, VoxelAtlasBundle } from './textures';
import { InfiniteVoxelWorld, WATER_LEVEL } from '../world/infiniteWorld';
import { stampStructure, STRUCTURE_CATALOG } from '../world/structures';
import { createFurnitureMesh, FURNITURE_CATALOG } from '../mods/furniture';
import { createVaultDoor, LiveVaultDoor, updateVaultDoor } from '../mods/vaultDoor';
import { createVehicleMesh, LiveVehicle, VEHICLE_CATALOG } from '../mods/vehicles';
import { NUKE_CATALOG, NukeSystem } from '../mods/nukes';
import { createUprightNpcMesh, LiveNpc, NPC_CATALOG } from '../mods/npcs';
import { sfx } from '../audio/sfx';

const SAVE_KEY = 'krassman_1_0_1_save';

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
  biome: string;
  loadedChunks: number;
  daysPlayed: number;
  isNight: boolean;
  settings: GameSettings;
  health: number;
  hunger: number;
  flying: boolean;
  inLiquid: BlockId | null;
  activeEffects: ActiveStatusEffect[];
  hotbar: HotbarItem[];
  activeSlot: number;
  activeVehicle: LiveVehicle | null;
  nearVehicle: LiveVehicle | null;
  screenFlashAlpha: number;
  armor: ArmorSet;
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
  public readonly world: InfiniteVoxelWorld;

  // Settings & Survival Stats
  public settings: GameSettings = {
    mode: 'creativo',
    difficulty: 'normal',
    renderDistance: 4,
    volume: 0.7,
  };
  public health = 100;
  public hunger = 100;
  public daysPlayed = 1;
  public timeOfDay = 0.24;
  public paused = true;

  // Player state
  public playerPos = new THREE.Vector3(0.5, 15, 0.5);
  public playerVel = new THREE.Vector3();
  public yaw = -Math.PI / 2; // facing +X toward NPCs, beach & ocean
  public pitch = -0.06;
  public isGrounded = false;
  public flying = false;
  public inLiquid: BlockId | null = null;
  private wasInLiquid = false;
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

  // Inventory, Armor & Custom Blocks
  public hotbar: HotbarItem[] = DEFAULT_HOTBAR.map((i) => ({ ...i }));
  public activeSlot = 0;
  public armor: ArmorSet = { casco: 'none', pechera: 'none', pantalon: 'none', botas: 'none' };
  public customBlocks: CustomBlockDef[] = [];

  // Active Status Effects
  public activeEffects = new Map<StatusEffectId, ActiveStatusEffect>();

  // World Entities
  private furnitureRecords: PlacedFurnitureRecord[] = [];
  private furnitureMeshes = new Map<string, THREE.Group>();
  private vaultDoors: LiveVaultDoor[] = [];
  private vehicles: LiveVehicle[] = [];
  public activeVehicle: LiveVehicle | null = null;
  private npcs: LiveNpc[] = [];
  private nukes: NukeSystem;

  // Helpers
  private highlightBox: THREE.LineSegments;
  private clock = new THREE.Clock();
  private rafId = 0;
  private hudTimer = 0;
  private saveTimer = 0;
  private envCheckTimer = 0;
  private engineSoundTimer = 0;
  private lastUpTapTime = 0;

  constructor(private container: HTMLElement, private callbacks: EngineCallbacks) {
    this.camera = new THREE.PerspectiveCamera(
      68,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      210
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.atlas = createVoxelAtlas();
    this.world = new InfiniteVoxelWorld(
      this.atlas.opaqueMaterial,
      this.atlas.transparentMaterial,
      this.atlas.emissiveMaterial,
      {
        onNaturalFurniture: (type, x, y, z, rotY) => {
          if (this.furnitureRecords.length < 48) {
            this.restoreFurniture({
              id: `nf_${Math.floor(x)}_${Math.floor(z)}_${type}`,
              type,
              x,
              y,
              z,
              rotY,
            });
          }
        },
        onNaturalVaultDoor: (x, y, z, rotY) => {
          if (this.vaultDoors.length < 16) {
            this.restoreVaultDoor({
              id: `nvd_${Math.floor(x)}_${Math.floor(z)}`,
              x,
              y,
              z,
              rotY,
              open: false,
            });
          }
        },
        onNaturalNpc: (type, x, y, z) => {
          if (this.npcs.length < 24) {
            this.spawnNpcInternal(type, new THREE.Vector3(x, y, z));
          }
        },
      }
    );
    this.scene.add(this.world.group);

    const boxGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.015, 1.015, 1.015));
    this.highlightBox = new THREE.LineSegments(boxGeo, new THREE.LineBasicMaterial({ color: 0xffffff }));
    this.highlightBox.visible = false;
    this.scene.add(this.highlightBox);

    this.nukes = new NukeSystem(this.scene, this.world, (msg) => this.callbacks.onToast(msg));

    this.updateAtmosphere();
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

  public hasSavedGame(): boolean {
    try {
      return !!localStorage.getItem(SAVE_KEY);
    } catch {
      return false;
    }
  }

  public applySettings(s: Partial<GameSettings>) {
    this.settings = { ...this.settings, ...s };
    sfx.volume = this.settings.volume;
    if (this.settings.mode === 'supervivencia') {
      this.flying = false;
    }
    this.emitSnapshot();
  }

  public startNewWorld(settings: GameSettings) {
    this.applySettings(settings);
    this.clearDynamicEntities();
    this.nukes.clearAll();
    this.activeEffects.clear();
    this.world.reset(Math.floor(Math.random() * 900000) + 100000);
    this.world.ensureSpawnChunks(0, 0, Math.min(3, this.settings.renderDistance));

    const sy = this.world.getSurfaceY(0, 0);
    this.playerPos.set(0.5, sy, 0.5);
    this.playerVel.set(0, 0, 0);
    this.yaw = -Math.PI / 2;
    this.pitch = -0.06;
    this.flying = false;
    this.isGrounded = true;
    this.health = 100;
    this.hunger = 100;
    this.daysPlayed = 1;
    this.timeOfDay = 0.24;

    // Spawn 1 Villager & 1 Modern Military right ahead in view so the world feels alive immediately!
    const vY = this.world.getSurfaceY(6, -2);
    const mY = this.world.getSurfaceY(7, 2);
    this.spawnNpcInternal('aldeano_herrero', new THREE.Vector3(6.5, vY, -2.5));
    this.spawnNpcInternal('militar_moderno', new THREE.Vector3(7.5, mY, 2.5));

    this.paused = false;
    this.updateAtmosphere();
    this.saveProgress();
    this.emitSnapshot();
  }

  public loadSavedGame(overrideSettings?: Partial<GameSettings>): boolean {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw) as SaveData101;
      if (data.version !== '1.0.1') return false;

      this.clearDynamicEntities();
      this.nukes.clearAll();
      this.activeEffects.clear();

      this.applySettings({ ...data.settings, ...overrideSettings });
      this.world.reset(data.seed || 1012026);

      if (Array.isArray(data.customBlocks)) {
        this.customBlocks = data.customBlocks;
        for (const cb of this.customBlocks) {
          this.atlas.updateCustomBlockTile(cb);
          BLOCK_CATALOG[cb.blockId].name = cb.name;
        }
      }

      if (data.playerPos) {
        this.playerPos.set(data.playerPos.x, data.playerPos.y, data.playerPos.z);
        this.yaw = data.playerPos.yaw;
        this.pitch = data.playerPos.pitch;
        this.flying = !!data.playerPos.flying && this.settings.mode === 'creativo';
      }

      this.world.ensureSpawnChunks(this.playerPos.x, this.playerPos.z, Math.min(3, this.settings.renderDistance));
      if (Array.isArray(data.modifiedBlocks)) {
        this.world.applySavedModifications(data.modifiedBlocks);
      }

      this.daysPlayed = data.daysPlayed || 1;
      this.timeOfDay = typeof data.timeOfDay === 'number' ? data.timeOfDay : 0.24;
      this.health = data.health ?? 100;
      this.hunger = data.hunger ?? 100;
      if (Array.isArray(data.hotbar) && data.hotbar.length === 9) this.hotbar = data.hotbar;
      this.activeSlot = Math.max(0, Math.min(8, data.activeSlot || 0));
      if (data.armor) this.armor = data.armor;

      if (Array.isArray(data.furniture)) {
        for (const f of data.furniture) this.restoreFurniture(f);
      }
      if (Array.isArray(data.vaultDoors)) {
        for (const vd of data.vaultDoors) this.restoreVaultDoor(vd);
      }
      if (Array.isArray(data.npcs)) {
        for (const n of data.npcs) this.spawnNpcInternal(n.type, new THREE.Vector3(n.x, n.y, n.z), n.id);
      }

      this.paused = false;
      this.updateAtmosphere();
      this.emitSnapshot();
      this.callbacks.onToast('💾 Mundo cargado');
      return true;
    } catch {
      return false;
    }
  }

  public saveProgress() {
    try {
      const save: SaveData101 = {
        version: '1.0.1',
        timestamp: Date.now(),
        seed: this.world.seed,
        settings: { ...this.settings },
        daysPlayed: this.daysPlayed,
        timeOfDay: this.timeOfDay,
        health: Math.round(this.health),
        hunger: Math.round(this.hunger),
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
        modifiedBlocks: this.world.exportModifications(),
        furniture: this.furnitureRecords,
        vaultDoors: this.vaultDoors.map((d) => d.record),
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
      // Ignore storage quota errors
    }
  }

  private clearDynamicEntities() {
    for (const m of this.furnitureMeshes.values()) { this.scene.remove(m); disposeObject3D(m); }
    this.furnitureMeshes.clear();
    this.furnitureRecords = [];
    for (const d of this.vaultDoors) { this.scene.remove(d.group); disposeObject3D(d.group); }
    this.vaultDoors = [];
    for (const v of this.vehicles) { this.scene.remove(v.mesh); disposeObject3D(v.mesh); }
    this.vehicles = [];
    this.activeVehicle = null;
    for (const n of this.npcs) { this.scene.remove(n.mesh); disposeObject3D(n.mesh); }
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

  public hasAntiRadiationArmor(): boolean {
    const pieces = [this.armor.casco, this.armor.pechera, this.armor.pantalon, this.armor.botas];
    return pieces.filter((p) => p === 'plomo').length >= 2;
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

    const idx = this.customBlocks.findIndex((b) => b.slot === slot);
    if (idx >= 0) this.customBlocks[idx] = def;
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
    this.callbacks.onToast(`🎨 ¡Bloque "${cleanName}" creado y equipado!`);
    return def;
  }

  public applyStatusEffect(id: StatusEffectId, duration: number) {
    if (id === 'radiacion' && this.hasAntiRadiationArmor()) return;
    const existing = this.activeEffects.get(id);
    if (existing) {
      existing.remaining = Math.max(existing.remaining, duration);
      existing.duration = Math.max(existing.duration, duration);
    } else {
      this.activeEffects.set(id, { id, remaining: duration, duration });
    }
  }

  public handleUpButtonTap() {
    const now = performance.now();
    if (!this.activeVehicle && this.settings.mode === 'creativo' && now - this.lastUpTapTime < 280) {
      this.flying = !this.flying;
      this.playerVel.y = 0;
      this.callbacks.onToast(this.flying ? '🪽 Modo Vuelo activado' : '👟 Modo Caminar');
      this.lastUpTapTime = 0;
      this.emitSnapshot();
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
    dir.applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')).normalize();
    return dir;
  }

  public performUseOrPlace() {
    if (this.paused || this.activeVehicle) return;
    sfx.unlock();

    const eye = this.playerPos.clone().add(new THREE.Vector3(0, 1.55, 0));
    const dir = this.getLookDirection();

    // 1. Check interactive Vault Gear Door first!
    for (const vd of this.vaultDoors) {
      const doorCenter = new THREE.Vector3(vd.record.x, vd.record.y + 1.5, vd.record.z);
      const toDoor = doorCenter.clone().sub(eye);
      if (toDoor.length() < 6.0 && toDoor.normalize().dot(dir) > 0.86) {
        vd.record.open = !vd.record.open;
        sfx.playVaultDoor();
        this.callbacks.onToast(vd.record.open ? '⚙️ Puerta de Refugio abriéndose...' : '⚙️ Puerta de Refugio cerrándose...');
        return;
      }
    }

    const hit = this.world.raycast(eye, dir, 8.5);

    // 2. Check interactive wooden Door block
    if (hit && (hit.blockId === BlockId.DoorClosed || hit.blockId === BlockId.DoorOpen)) {
      const next = hit.blockId === BlockId.DoorClosed ? BlockId.DoorOpen : BlockId.DoorClosed;
      this.world.setBlock(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z, next);
      sfx.playButton();
      return;
    }

    const item = this.hotbar[this.activeSlot];
    if (!item) return;

    // 3. Tools (Beber Jugo de Manzana, Espada, Pico)
    if (item.kind === 'tool') {
      const toolId = item.id as ToolId;
      if (toolId === 'beber_jugo') {
        this.hunger = Math.min(100, this.hunger + 35);
        this.health = Math.min(100, this.health + 25);
        this.activeEffects.delete('hambre');
        sfx.playDrink();
        this.callbacks.onToast('🧃 ¡Bebiste Jugo de Manzana! (+Hambre +Vida)');
        this.emitSnapshot();
        return;
      }
      if (toolId === 'pico_hierro') {
        this.performBreak();
        return;
      }
      if (toolId === 'espada_acero') {
        // Attack nearest hostile NPC in front
        for (const n of this.npcs) {
          if (n.meta.role === 'hostil' && n.position.distanceTo(this.playerPos) < 4.5) {
            n.hp -= 45;
            sfx.playBreak();
            this.callbacks.onToast('🗡️ ¡Golpe con Espada!');
            return;
          }
        }
        sfx.playButton();
        return;
      }
    }

    // 4. Nuclear Weapons
    if (item.kind === 'nuke') {
      const meta = NUKE_CATALOG[item.id as NukeId];
      if (!meta) return;
      if (meta.id === 'misil_nuclear') {
        const start = this.playerPos.clone().add(new THREE.Vector3(0, 2.2, 0));
        const target = hit ? hit.blockPos.clone().addScalar(0.5) : this.playerPos.clone().addScaledVector(dir, 26);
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

    // 5. Vehicles
    if (item.kind === 'vehicle') {
      this.spawnVehicle(item.id as VehicleId, hit ? hit.placePos : null);
      return;
    }

    // 6. Characters (Villagers & Modern Military)
    if (item.kind === 'npc') {
      const pos = hit
        ? new THREE.Vector3(hit.placePos.x + 0.5, hit.placePos.y, hit.placePos.z + 0.5)
        : this.playerPos.clone().addScaledVector(new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), 3.5);
      pos.y = this.world.getSurfaceY(pos.x, pos.z);
      this.spawnNpcInternal(item.id as NpcId, pos);
      sfx.playBuild();
      this.callbacks.onToast(`${NPC_CATALOG[item.id as NpcId].icon} ${NPC_CATALOG[item.id as NpcId].name} colocado`);
      return;
    }

    // 7. Full Buildings & Vault Shelters (1-tap!)
    if (item.kind === 'structure') {
      const sId = item.id as StructureId;
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const base = hit
        ? hit.placePos
        : this.playerPos.clone().addScaledVector(forward, 7);
      const sy = this.world.getSurfaceY(base.x, base.z);
      const res = stampStructure(sId, base.x, sy, base.z, (x, y, z, b) => {
        this.world.setBlock(x, y, z, b, true, false);
      });
      this.world.flushDirtyChunks();
      for (const f of res.furnitureToAdd) {
        this.restoreFurniture({
          id: `sf_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          type: f.type,
          x: f.x,
          y: f.y,
          z: f.z,
          rotY: f.rotY,
        });
      }
      for (const vd of res.vaultDoorsToAdd) {
        this.restoreVaultDoor({
          id: `vd_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          x: vd.x,
          y: vd.y,
          z: vd.z,
          rotY: vd.rotY,
          open: false,
        });
      }
      sfx.playBuild();
      this.callbacks.onToast(`${STRUCTURE_CATALOG[sId].icon} ${STRUCTURE_CATALOG[sId].name} construido`);
      return;
    }

    // 8. Furniture & Consoles
    if (item.kind === 'furniture') {
      const fId = item.id as FurnitureId;
      const pos = hit ? hit.placePos : this.playerPos.clone().addScaledVector(new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), 3);
      this.restoreFurniture({
        id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        type: fId,
        x: Math.floor(pos.x) + 0.5,
        y: Math.floor(pos.y),
        z: Math.floor(pos.z) + 0.5,
        rotY: this.yaw,
      });
      sfx.playBuild();
      this.callbacks.onToast(`${FURNITURE_CATALOG[fId].icon} ${FURNITURE_CATALOG[fId].name} colocado`);
      return;
    }

    // 9. Blocks & 5 Liquids (including Gasoline refueling nearby vehicle!)
    if (item.kind === 'block' && item.blockId) {
      if (item.blockId === BlockId.Gasoline) {
        const nearV = this.findNearestVehicle(5.5);
        if (nearV) {
          nearV.fuel = 100;
          sfx.playDrink();
          this.callbacks.onToast(`⛽ ¡${nearV.meta.name} recargado al 100% de Gasolina!`);
          return;
        }
      }
      if (!hit) return;
      const p = hit.placePos;
      if (
        !BLOCK_CATALOG[item.blockId]?.liquid &&
        Math.hypot(p.x + 0.5 - this.playerPos.x, p.z + 0.5 - this.playerPos.z) < 0.72 &&
        p.y >= Math.floor(this.playerPos.y) &&
        p.y <= Math.floor(this.playerPos.y + 1.6)
      ) {
        return;
      }
      this.world.setBlock(p.x, p.y, p.z, item.blockId);
      sfx.playBuild();

      // If Lava placed next to Oil or Gasoline -> instant flammable blast!
      if (item.blockId === BlockId.Lava || item.blockId === BlockId.Oil || item.blockId === BlockId.Gasoline) {
        this.checkFlammableReaction(p.x, p.y, p.z);
      }
    }
  }

  private checkFlammableReaction(x: number, y: number, z: number) {
    let hasLava = false;
    let hasFuel = false;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const b = this.world.getBlock(x + dx, y, z + dz);
        if (b === BlockId.Lava) hasLava = true;
        if (b === BlockId.Oil || b === BlockId.Gasoline) hasFuel = true;
      }
    }
    if (hasLava && hasFuel) {
      this.nukes.detonateAt(new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5), NUKE_CATALOG.tnt);
      this.callbacks.onToast('🔥 ¡Combustible inflamado!');
    }
  }

  public performBreak() {
    if (this.paused || this.activeVehicle) return;
    sfx.unlock();
    const eye = this.playerPos.clone().add(new THREE.Vector3(0, 1.55, 0));
    const dir = this.getLookDirection();
    const hit = this.world.raycast(eye, dir, 8.5);
    if (!hit) return;

    if (hit.blockId === BlockId.TNT) {
      this.nukes.armBombAt(hit.blockPos, NUKE_CATALOG.tnt);
      return;
    }
    if (hit.blockId === BlockId.NukeBomb) {
      this.nukes.armBombAt(hit.blockPos, NUKE_CATALOG.bomba_nuclear);
      return;
    }

    this.world.setBlock(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z, BlockId.Air);
    sfx.playBreak();
  }

  private spawnVehicle(vId: VehicleId, placePos: THREE.Vector3 | null) {
    const meta = VEHICLE_CATALOG[vId];
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const p = placePos ? placePos.clone().add(new THREE.Vector3(0.5, 0.1, 0.5)) : this.playerPos.clone().addScaledVector(forward, 4);
    p.y = this.world.getSurfaceY(p.x, p.z) + 0.1;

    const mesh = createVehicleMesh(vId);
    mesh.position.copy(p);
    mesh.rotation.y = this.yaw;
    this.scene.add(mesh);

    const v: LiveVehicle = {
      id: `v_${Date.now()}`,
      type: vId,
      meta,
      mesh,
      position: p,
      yaw: this.yaw,
      speed: 0,
      fuel: 100,
      nitroActive: false,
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
      this.playerPos.set(v.position.x + 2, this.world.getSurfaceY(v.position.x + 2, v.position.z) + 0.2, v.position.z);
      this.playerVel.set(0, 0, 0);
      this.emitSnapshot();
      return;
    }
    const near = this.findNearestVehicle(6.5);
    if (near) {
      this.activeVehicle = near;
      this.emitSnapshot();
    }
  }

  private findNearestVehicle(maxDist: number): LiveVehicle | null {
    let best: LiveVehicle | null = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      const d = v.position.distanceTo(this.playerPos);
      if (d < bestD) { bestD = d; best = v; }
    }
    return best;
  }

  private restoreFurniture(rec: PlacedFurnitureRecord) {
    if (this.furnitureMeshes.has(rec.id)) return;
    const mesh = createFurnitureMesh(rec.type);
    mesh.position.set(rec.x, rec.y, rec.z);
    mesh.rotation.y = rec.rotY;
    this.scene.add(mesh);
    this.furnitureMeshes.set(rec.id, mesh);
    this.furnitureRecords.push(rec);
  }

  private restoreVaultDoor(rec: PlacedVaultDoorRecord) {
    if (this.vaultDoors.some((d) => d.record.id === rec.id)) return;
    const door = createVaultDoor(rec);
    this.scene.add(door.group);
    this.vaultDoors.push(door);
  }

  private spawnNpcInternal(type: NpcId, pos: THREE.Vector3, id?: string) {
    if (this.npcs.length >= 30) return;
    const mesh = createUprightNpcMesh(type);
    mesh.position.set(pos.x, pos.y, pos.z);
    // CRITICAL: strictly vertical (+Y upright), ONLY yaw on Y axis!
    mesh.rotation.set(0, 0, 0);
    this.scene.add(mesh);
    this.npcs.push({
      id: id || `npc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type,
      meta: NPC_CATALOG[type],
      mesh,
      position: pos.clone(),
      targetPos: pos.clone(),
      yaw: 0,
      waitTimer: 1.5 + Math.random() * 2,
      hp: 100,
      attackCooldown: 0,
    });
  }

  public isNight(): boolean {
    return this.timeOfDay > 0.56 && this.timeOfDay < 0.94;
  }

  private updateAtmosphere() {
    const sunAngle = this.timeOfDay * Math.PI * 2;
    const dayFactor = Math.max(0, Math.min(1, Math.sin(sunAngle) * 0.85 + 0.5));
    const sky = new THREE.Color(0x0f172a).lerp(new THREE.Color(0x7dd3fc), dayFactor);
    this.scene.background = sky;
    const fogFar = Math.max(48, this.settings.renderDistance * 16 - 4);
    if (!this.scene.fog) this.scene.fog = new THREE.Fog(sky.getHex(), fogFar * 0.45, fogFar);
    else {
      const f = this.scene.fog as THREE.Fog;
      f.color.copy(sky);
      f.near = fogFar * 0.45;
      f.far = fogFar;
    }

    const light = 0.42 + dayFactor * 0.58;
    this.atlas.opaqueMaterial.color.setRGB(light, light, Math.min(1, light + 0.04));
    this.atlas.transparentMaterial.color.setRGB(light, light, Math.min(1, light + 0.05));
    this.atlas.emissiveMaterial.color.setRGB(1, 1, 1);
  }

  private startLoop() {
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      const rawDt = this.clock.getDelta();
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      if (!this.paused) {
        const prevT = this.timeOfDay;
        this.timeOfDay = (this.timeOfDay + dt / 260) % 1;
        if (this.timeOfDay < prevT) this.daysPlayed++;
        this.updateAtmosphere();

        // Stream infinite chunks around player (throttled to 2 chunks/frame for 60 FPS!)
        this.world.updateAround(this.playerPos.x, this.playerPos.z, this.settings.renderDistance, 2);

        this.updatePlayerOrVehicle(dt);
        this.updateStatusEffectsAndEnv(dt);
        this.updateNpcs(dt);
        this.nukes.update(dt);
        for (const vd of this.vaultDoors) updateVaultDoor(vd, dt);

        this.saveTimer += dt;
        if (this.saveTimer >= 12) {
          this.saveTimer = 0;
          this.saveProgress();
        }
      }

      this.updateCameraAndHighlight();
      this.renderer.render(this.scene, this.camera);

      this.hudTimer += dt;
      if (this.hudTimer >= 0.14) {
        this.hudTimer = 0;
        this.emitSnapshot();
      }
    };
    tick();
  }

  private updateStatusEffectsAndEnv(dt: number) {
    // Decay active effects & apply survival damage
    for (const [id, eff] of this.activeEffects.entries()) {
      eff.remaining -= dt;
      if (eff.remaining <= 0) {
        this.activeEffects.delete(id);
        continue;
      }
      if (this.settings.mode === 'supervivencia') {
        const mult = this.settings.difficulty === 'dificil' ? 1.5 : this.settings.difficulty === 'facil' ? 0.6 : this.settings.difficulty === 'pacifico' ? 0 : 1;
        if (id === 'radiacion') this.health -= 4.5 * mult * dt;
        if (id === 'veneno') this.health -= 5.0 * mult * dt;
        if (id === 'quemaduras') this.health -= 7.0 * mult * dt;
        if (id === 'hambre' && this.hunger <= 5) this.health -= 2.5 * mult * dt;
      }
    }

    // Survival hunger drain & respawn on 0 HP
    if (this.settings.mode === 'supervivencia') {
      const moving = Math.abs(this.input.moveX) > 0.1 || Math.abs(this.input.moveZ) > 0.1;
      if (moving) {
        this.hunger = Math.max(0, this.hunger - (this.input.sprint ? 1.6 : 0.45) * dt);
      }
      if (this.hunger < 25) this.applyStatusEffect('hambre', 3);
      if (this.health <= 0) {
        this.health = 100;
        this.hunger = 100;
        this.activeEffects.clear();
        const sy = this.world.getSurfaceY(0, 0);
        this.playerPos.set(0.5, sy, 0.5);
        this.callbacks.onToast('❤️ Reapareciste en el punto inicial');
      }
    }

    // Periodic environmental hazard check (every 0.35s for zero CPU overhead)
    this.envCheckTimer += dt;
    if (this.envCheckTimer < 0.35) return;
    this.envCheckTimer = 0;

    // Liquid effects
    if (this.inLiquid === BlockId.Water) {
      this.activeEffects.delete('quemaduras');
    } else if (this.inLiquid === BlockId.Lava) {
      this.applyStatusEffect('quemaduras', 6);
    }

    // Ice / Cold tundra check
    const underfoot = this.world.getBlock(this.playerPos.x, this.playerPos.y - 0.2, this.playerPos.z);
    if (underfoot === BlockId.Ice || this.world.getBiomeAt(this.playerPos.x, this.playerPos.z) === 'tundra') {
      this.applyStatusEffect('hielo', 4);
    }

    // Uranium / Nuclear radiation check
    let radiated = false;
    for (const z of this.nukes.radiationZones) {
      if (this.playerPos.distanceTo(z.center) <= z.radius) {
        radiated = true;
        break;
      }
    }
    if (!radiated) {
      const px = Math.floor(this.playerPos.x);
      const py = Math.floor(this.playerPos.y);
      const pz = Math.floor(this.playerPos.z);
      for (let dx = -2; dx <= 2 && !radiated; dx++) {
        for (let dy = -1; dy <= 2 && !radiated; dy++) {
          for (let dz = -2; dz <= 2 && !radiated; dz++) {
            const b = this.world.getBlock(px + dx, py + dy, pz + dz);
            if (b === BlockId.UraniumBlock || b === BlockId.UraniumOre) radiated = true;
          }
        }
      }
    }
    if (radiated) {
      if (this.hasAntiRadiationArmor()) {
        this.activeEffects.delete('radiacion');
      } else {
        this.applyStatusEffect('radiacion', 5);
        sfx.playGeigerClick();
      }
    }
  }

  private updatePlayerOrVehicle(dt: number) {
    if (this.activeVehicle) {
      this.updateVehicleControl(this.activeVehicle, dt);
      return;
    }

    const oilSlow = this.inLiquid === BlockId.Oil ? 0.45 : 1;
    const iceSlow = this.activeEffects.has('hielo') ? 0.72 : 1;
    const baseSpeed = (this.input.sprint ? 11.2 : 6.8) * oilSlow * iceSlow;
    const speed = this.flying ? baseSpeed * 1.4 : this.inLiquid ? Math.min(5.2, baseSpeed) : baseSpeed;

    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const move = new THREE.Vector3()
      .addScaledVector(forward, -this.input.moveZ)
      .addScaledVector(right, this.input.moveX);
    if (move.lengthSq() > 1) move.normalize();

    const prevX = this.playerPos.x;
    const prevZ = this.playerPos.z;

    this.inLiquid =
      this.world.isLiquid(this.playerPos.x, this.playerPos.y + 0.25, this.playerPos.z) ||
      this.world.isLiquid(this.playerPos.x, this.playerPos.y + 1.05, this.playerPos.z);

    if (this.inLiquid && !this.wasInLiquid) sfx.playSplash();
    this.wasInLiquid = !!this.inLiquid;

    // Horizontal movement with 1-block AUTO-STEP (works on land AND exiting water/pools!)
    const tryAxis = (axis: 'x' | 'z', delta: number) => {
      if (Math.abs(delta) < 1e-6) return;
      const nx = axis === 'x' ? this.playerPos.x + delta : this.playerPos.x;
      const nz = axis === 'z' ? this.playerPos.z + delta : this.playerPos.z;
      if (!this.collidesBodyAt(nx, this.playerPos.y, nz)) {
        this.playerPos.x = nx;
        this.playerPos.z = nz;
        return;
      }
      const stepY = Math.floor(this.playerPos.y) + 1.01;
      if (
        (this.isGrounded || this.inLiquid || this.flying) &&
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

    tryAxis('x', move.x * speed * dt);
    tryAxis('z', move.z * speed * dt);

    const horizSpeed = dt > 0 ? Math.hypot(this.playerPos.x - prevX, this.playerPos.z - prevZ) / dt : 0;
    const GROUND_EPS = 0.04;
    const floorTop = this.getFloorTopAt(this.playerPos.x, this.playerPos.y, this.playerPos.z, GROUND_EPS);

    if (this.flying) {
      this.isGrounded = false;
      const vy = (this.input.up ? 9.5 : 0) - (this.input.down ? 9.5 : 0);
      const nextY = Math.max(1.5, Math.min(34, this.playerPos.y + vy * dt));
      if (vy < 0 && this.hasFloorContact(this.playerPos.x, nextY, this.playerPos.z)) {
        this.playerPos.y = Math.floor(nextY) + 1;
        this.flying = false;
        this.isGrounded = true;
      } else {
        this.playerPos.y = nextY;
      }
      this.playerVel.y = 0;
    } else if (this.inLiquid) {
      this.isGrounded = false;
      if (this.input.up) this.playerVel.y = 5.4;
      else if (this.input.down) this.playerVel.y = -4.0;
      else this.playerVel.y = this.playerPos.y < WATER_LEVEL - 0.15 ? 1.8 : -1.2;
      const nextY = this.playerPos.y + this.playerVel.y * dt;
      if (this.playerVel.y < 0 && this.hasFloorContact(this.playerPos.x, nextY, this.playerPos.z)) {
        this.playerPos.y = Math.floor(nextY) + 1;
        this.playerVel.y = 0;
      } else {
        this.playerPos.y = Math.max(1.5, nextY);
      }
    } else if (floorTop !== null && this.playerVel.y <= 0 && Math.abs(this.playerPos.y - floorTop) <= GROUND_EPS + 0.02) {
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
    for (const dx of [-r, r])
      for (const dz of [-r, r])
        if (this.world.isSolid(x + dx, blockY, z + dz)) return blockY + 1;
    return null;
  }

  private hasFloorContact(x: number, y: number, z: number): boolean {
    const r = 0.28;
    const blockY = Math.floor(y);
    for (const dx of [-r, r])
      for (const dz of [-r, r])
        if (this.world.isSolid(x + dx, blockY, z + dz)) return true;
    return false;
  }

  private collidesBodyAt(x: number, y: number, z: number): boolean {
    const r = 0.28;
    for (const dx of [-r, r])
      for (const dz of [-r, r])
        if (this.world.isSolid(x + dx, y + 0.15, z + dz) || this.world.isSolid(x + dx, y + 1.45, z + dz))
          return true;
    return false;
  }

  private collidesHeadAt(x: number, y: number, z: number): boolean {
    const r = 0.28;
    for (const dx of [-r, r])
      for (const dz of [-r, r])
        if (this.world.isSolid(x + dx, y, z + dz)) return true;
    return false;
  }

  private updateVehicleControl(v: LiveVehicle, dt: number) {
    v.yaw -= this.input.moveX * 2.15 * dt;
    this.yaw = v.yaw;

    const needsFuel = this.settings.mode === 'supervivencia';
    const hasFuel = !needsFuel || v.fuel > 0;
    const throttle = hasFuel ? -this.input.moveZ : 0;
    const nitroOn = (this.input.nitro || this.input.sprint) && v.meta.hasNitro && hasFuel && Math.abs(throttle) > 0.1;

    if (nitroOn && !v.nitroActive) sfx.playNitro();
    v.nitroActive = nitroOn;
    if (needsFuel && Math.abs(throttle) > 0.1) {
      v.fuel = Math.max(0, v.fuel - (nitroOn ? 4.5 : 1.6) * dt);
    }

    const maxSpd = v.meta.speed * (nitroOn ? v.meta.nitroMultiplier : 1);
    v.speed += (throttle * maxSpd - v.speed) * Math.min(1, dt * 4.5);

    const forward = new THREE.Vector3(-Math.sin(v.yaw), 0, -Math.cos(v.yaw));
    const nx = v.position.x + forward.x * v.speed * dt;
    const nz = v.position.z + forward.z * v.speed * dt;

    if (v.meta.domain === 'land') {
      const sy = this.world.getSurfaceY(nx, nz);
      const liq = this.world.isLiquid(nx, sy - 1, nz);
      if (!liq && Math.abs(sy - v.position.y) <= 2.2) {
        v.position.x = nx;
        v.position.z = nz;
        v.position.y += (sy - v.position.y) * Math.min(1, dt * 10);
      } else {
        v.speed *= 0.45;
      }
    } else {
      v.position.x = nx;
      v.position.z = nz;
      const climb = (this.input.up ? 1 : 0) - (this.input.down ? 1 : 0);
      const minY = this.world.getSurfaceY(nx, nz) + 0.5;
      v.position.y = Math.max(minY, Math.min(34, v.position.y + climb * 9.5 * dt));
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

  /**
   * STRICTLY UPRIGHT NPC UPDATE:
   * - Updates position to exact ground surfaceY
   * - Rotates ONLY around Y axis: mesh.rotation.set(0, yaw, 0) (NEVER X or Z!)
   */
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

      // Military defends against Hostile Mutants
      if (n.meta.role === 'militar') {
        const hostile = this.npcs.find(
          (o) => o.meta.role === 'hostil' && o.hp > 0 && o.position.distanceTo(n.position) < 20
        );
        if (hostile) {
          const d = hostile.position.distanceTo(n.position);
          if (d <= 6.5) {
            n.yaw = Math.atan2(hostile.position.x - n.position.x, hostile.position.z - n.position.z);
            n.mesh.rotation.set(0, n.yaw, 0);
            if (n.attackCooldown <= 0) {
              n.attackCooldown = 0.7;
              hostile.hp -= 28;
            }
          } else {
            this.walkUprightNpcToward(n, hostile.position, 3.6, dt);
          }
          continue;
        }
      }

      // Hostile inflicts Veneno on player in Survival (non-Peaceful)
      if (n.meta.role === 'hostil' && this.settings.difficulty !== 'pacifico') {
        const dp = n.position.distanceTo(this.playerPos);
        if (dp < 14) {
          if (dp < 2.2) {
            if (n.attackCooldown <= 0) {
              n.attackCooldown = 1.4;
              this.applyStatusEffect('veneno', 5);
            }
          } else {
            this.walkUprightNpcToward(n, this.playerPos, 2.8, dt);
          }
          continue;
        }
      }

      // Gentle stroll / patrol
      n.waitTimer -= dt;
      const distGoal = Math.hypot(n.targetPos.x - n.position.x, n.targetPos.z - n.position.z);
      if (distGoal < 0.7 || n.waitTimer <= 0) {
        n.waitTimer = 3.5 + Math.random() * 4;
        const rx = n.position.x + (Math.random() - 0.5) * 10;
        const rz = n.position.z + (Math.random() - 0.5) * 10;
        n.targetPos.set(rx, this.world.getSurfaceY(rx, rz), rz);
      } else {
        this.walkUprightNpcToward(n, n.targetPos, n.meta.role === 'militar' ? 2.4 : 1.7, dt);
      }
    }
  }

  private walkUprightNpcToward(n: LiveNpc, goal: THREE.Vector3, speed: number, dt: number) {
    const dx = goal.x - n.position.x;
    const dz = goal.z - n.position.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.08) return;
    const nx = n.position.x + (dx / len) * speed * dt;
    const nz = n.position.z + (dz / len) * speed * dt;
    const sy = this.world.getSurfaceY(nx, nz);
    if (this.world.isLiquid(nx, sy - 1, nz)) {
      n.waitTimer = 0;
      return;
    }
    n.position.set(nx, sy, nz);
    n.yaw = Math.atan2(dx, dz);
    n.mesh.position.set(nx, sy, nz);
    // GUARANTEE: strictly upright on +Y (rotation.x = 0, rotation.z = 0)
    n.mesh.rotation.set(0, n.yaw, 0);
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

    const crouchOffset = this.input.down && !this.flying && !this.inLiquid ? -0.32 : 0;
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
      biome: this.world.getBiomeAt(this.playerPos.x, this.playerPos.z),
      loadedChunks: this.world.getLoadedChunkCount(),
      daysPlayed: this.daysPlayed,
      isNight: this.isNight(),
      settings: { ...this.settings },
      health: Math.round(this.health),
      hunger: Math.round(this.hunger),
      flying: this.flying,
      inLiquid: this.inLiquid,
      activeEffects: Array.from(this.activeEffects.values()).map((e) => ({ ...e })),
      hotbar: this.hotbar,
      activeSlot: this.activeSlot,
      activeVehicle: this.activeVehicle,
      nearVehicle: this.activeVehicle ? null : this.findNearestVehicle(6.5),
      screenFlashAlpha: this.nukes.screenFlashAlpha,
      armor: { ...this.armor },
    });
  }

  public dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
  }
}
