import * as THREE from 'three';
import {
  MAX_CHEST_SLOTS,
  MAX_CUSTOM_BLOCKS,
  MAX_PLAYER_Y,
  MAX_STACK_SIZE,
  TRUCK_CARGO_SLOTS,
} from '../config/version';
import {
  ActiveStatusEffect,
  AnimalId,
  ArmorSet,
  ArmorSlot,
  ArmorTier,
  BlockId,
  BucketId,
  ChestSlotEntry,
  CropSeedId,
  CustomBlockDef,
  FoodId,
  FurnitureId,
  GameSettings,
  HotbarItem,
  NpcId,
  NukeId,
  PlacedAnimalRecord,
  PlacedFurnitureRecord,
  PlacedNpcRecord,
  PlacedVaultDoorRecord,
  SaveData200,
  ShotgunId,
  StatusEffectId,
  StructureId,
  ToolId,
  VaultProtectedBox,
  VehicleId,
} from '../types';
import {
  BLOCK_CATALOG,
  BUCKET_ITEMS,
  CROP_SEEDS,
  FOOD_ITEMS,
  getBlockBreakTime,
  SHOTGUN_CATALOG,
  SURVIVAL_EMPTY_HOTBAR,
} from '../data/catalog';
import { CraftingRecipe } from '../data/crafting';
import { createVoxelAtlas, VoxelAtlasBundle } from './textures';
import { AtmosphericSky } from './skySystem';
import { GhostPreviewManager } from './ghostPreview';
import { InfiniteVoxelWorld, WATER_LEVEL } from '../world/infiniteWorld';
import { worldStorage } from '../world/worldStorage';
import { seedFromString } from '../world/noise';
import { getStructureFootprint, stampStructure, STRUCTURE_CATALOG } from '../world/structures';
import { createFurnitureMesh, FURNITURE_CATALOG, isBedFurniture } from '../mods/furniture';
import { createVaultDoor, isBlockedByVaultDoor, LiveVaultDoor, updateVaultDoor } from '../mods/vaultDoor';
import { createVehicleMesh, LiveVehicle, VEHICLE_CATALOG } from '../mods/vehicles';
import { createSiloMissile3DMesh, NUKE_CATALOG, NukeSystem } from '../mods/nukes';
import { ANIMAL_CATALOG, createAnimalMesh, LiveAnimal } from '../mods/animals';
import { createUprightHumanNpc, LiveNpc, NPC_CATALOG } from '../mods/npcs';
import { StructuralPhysicsSystem } from './structuralPhysics';
import {
  assembleCustomVehicle,
  exportCustomVehicleRecord,
  LiveCustomVehicle,
  parkCustomVehicleToBlocks,
  restoreCustomVehicle,
} from '../mods/customVehicles';
import { sfx } from '../audio/sfx';

const CHESTS_STORAGE_KEY = 'krassman_2_2_0_chests';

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
  timeOfDay: number;
  isNight: boolean;
  raining: boolean;
  insideSealedVault: boolean;
  linkedBombCount: number;
  settings: GameSettings;
  health: number;
  hunger: number;
  flying: boolean;
  inLiquid: BlockId | null;
  activeEffects: ActiveStatusEffect[];
  hotbar: Array<HotbarItem | null>;
  bag: Record<string, number>;
  activeSlot: number;
  activeVehicle: LiveVehicle | null;
  nearVehicle: LiveVehicle | null;
  activeCustomVehicle: LiveCustomVehicle | null;
  nearCustomVehicle: LiveCustomVehicle | null;
  screenFlashAlpha: number;
  armor: ArmorSet;
  placementRotationDeg: number;
  miningProgress: number;
  vehicleLanded: boolean;
}

export interface EngineCallbacks {
  onSnapshot: (snap: EngineSnapshot) => void;
  onToast: (msg: string) => void;
  onRequestDetonatorConfirm: (linkedCount: number) => void;
  onOpenSiloConsole: (siloPos: THREE.Vector3) => void;
  onOpenCraftingTab: (tier: 'basico' | 'avanzado') => void;
  onOpenChest: (chestKey: string, rec: PlacedFurnitureRecord) => void;
  onOpenTruckCargo: (truck: LiveVehicle) => void;
  onSelectVaultNumber: (onPicked: (num: number) => void) => void;
  onOpenCustomVehiclePrompt: (seatPos: THREE.Vector3) => void;
}

interface BulletTracer {
  line: THREE.Line;
  age: number;
}

export class KrassmanEngine {
  public readonly scene = new THREE.Scene();
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly atlas: VoxelAtlasBundle;
  public readonly sky: AtmosphericSky;
  public readonly world: InfiniteVoxelWorld;

  public settings: GameSettings = {
    mode: 'creativo',
    difficulty: 'normal',
    seedText: 'FALLOUT-2026',
    renderDistance: 4,
    volume: 0.7,
    rainMode: 'auto',
  };

  // Exact 3-min day (180s) + 3-min night (180s) = 360s full cycle!
  public daysPlayed = 1;
  public timeOfDay = 0.16;
  public raining = false;
  private rainWeatherTimer = 75;

  public health = 100;
  public hunger = 100;
  public paused = true;

  // Player state
  public playerPos = new THREE.Vector3(0.5, 15, 0.5);
  public playerVel = new THREE.Vector3();
  public knockbackVel = new THREE.Vector3();
  public yaw = -Math.PI / 2;
  public pitch = -0.05;
  public isGrounded = false;
  public flying = false;
  public inLiquid: BlockId | null = null;
  private wasInLiquid = false;
  private bobPhase = 0;
  private bobOffset = 0;
  private playerShotCooldown = 0;

  public input = {
    moveX: 0,
    moveZ: 0,
    up: false,
    down: false,
    sprint: false,
    nitro: false,
  };

  // Inventory, Bag, Armor & 20-Slot Custom Blocks (always starts clean!)
  public hotbar: Array<HotbarItem | null> = SURVIVAL_EMPTY_HOTBAR.map(() => null);
  public bag: Record<string, number> = {};
  public activeSlot = 0;
  public armor: ArmorSet = { casco: 'none', pechera: 'none', pantalon: 'none', botas: 'none' };
  public customBlocks: CustomBlockDef[] = [];
  public activeEffects = new Map<StatusEffectId, ActiveStatusEffect>();

  // Entities
  private furnitureRecords: PlacedFurnitureRecord[] = [];
  private furnitureMeshes = new Map<string, THREE.Group>();
  private chestStorage = new Map<string, ChestSlotEntry[]>();
  private vaultDoors: LiveVaultDoor[] = [];
  private vaultBoxes: VaultProtectedBox[] = [];
  private vehicles: LiveVehicle[] = [];
  public activeVehicle: LiveVehicle | null = null;
  private customVehicles: LiveCustomVehicle[] = [];
  public activeCustomVehicle: LiveCustomVehicle | null = null;
  private siloMissiles: THREE.Group[] = [];
  public toolDurability: Record<string, number> = {};
  private npcs: LiveNpc[] = [];
  private animals: LiveAnimal[] = [];
  private tracers: BulletTracer[] = [];
  public nukes: NukeSystem;
  public structuralPhysics!: StructuralPhysicsSystem;

  // Multi-world identity
  public currentWorldId = 'world_default';
  public currentWorldName = 'Mi Mundo 1';

  // Hold-to-break direct touch mining state
  private miningHeld = false;
  public miningProgress = 0;
  private miningTargetKey = '';
  private crackOverlayMesh!: THREE.Mesh;

  // Placement rotation (0, 1, 2, 3 -> 0°, 90°, 180°, 270°) & Real-time Ghost Preview
  public placementRotationSteps: 0 | 1 | 2 | 3 = 0;
  private ghostPreview: GhostPreviewManager;
  private raycaster = new THREE.Raycaster();

  private highlightBox: THREE.LineSegments;
  private clock = new THREE.Clock();
  private rafId = 0;
  private hudTimer = 0;
  private saveTimer = 0;
  private envCheckTimer = 0;
  private cropTickTimer = 0;
  private engineSoundTimer = 0;
  private lastUpTapTime = 0;

  constructor(private container: HTMLElement, private callbacks: EngineCallbacks) {
    this.camera = new THREE.PerspectiveCamera(
      68,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      230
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

    this.sky = new AtmosphericSky();
    this.scene.add(this.sky.group);

    this.atlas = createVoxelAtlas();
    this.world = new InfiniteVoxelWorld(
      this.atlas.opaqueMaterial,
      this.atlas.transparentMaterial,
      this.atlas.emissiveMaterial,
      {
        onNaturalFurniture: (type, x, y, z, rotY) => {
          this.restoreFurniture({
            id: `nf_${Math.floor(x)}_${Math.floor(y)}_${Math.floor(z)}_${type}`,
            type,
            x,
            y,
            z,
            rotY,
          });
        },
        onNaturalVaultDoor: (vaultNumber, x, y, z, rotY) => {
          this.restoreVaultDoor({
            id: `nvd_${Math.floor(x)}_${Math.floor(z)}`,
            vaultNumber,
            x,
            y,
            z,
            rotY,
            open: false,
          });
        },
        onNaturalNpc: (type, x, y, z) => {
          this.spawnNpcInternal(type, new THREE.Vector3(x, y, z));
        },
        onNaturalAnimal: (type, x, y, z) => {
          this.spawnAnimalInternal(type, new THREE.Vector3(x, y, z));
        },
        onNaturalSiloMissile: (x, y, z) => {
          this.spawnSiloMissileProp(x, y, z);
        },
        onNuclearChunkDamaged: (wx, wy, wz) => {
          this.structuralPhysics?.checkSupportAround(wx, wy, wz, 5);
        },
        onNaturalChestLoot: (x, y, z, entries) => {
          const key = this.getChestKey(x, y, z);
          if (!this.chestStorage.has(key)) {
            this.chestStorage.set(
              key,
              entries.slice(0, MAX_CHEST_SLOTS).map((e) => ({
                item: { ...e.item },
                count: Math.min(MAX_STACK_SIZE, e.count),
              }))
            );
          }
        },
        onNaturalVaultBox: (box) => {
          if (!this.vaultBoxes.some((vb) => vb.vaultId === box.vaultId)) {
            this.vaultBoxes.push(box);
          }
        },
        isBlockProtected: (x, y, z) => this.isBlockInsideSealedVault(x, y, z),
      }
    );
    this.scene.add(this.world.group);

    const boxGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.015, 1.015, 1.015));
    this.highlightBox = new THREE.LineSegments(boxGeo, new THREE.LineBasicMaterial({ color: 0xffffff }));
    this.highlightBox.visible = false;
    this.scene.add(this.highlightBox);

    this.crackOverlayMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.025, 1.025, 1.025),
      new THREE.MeshBasicMaterial({
        color: 0x09090b,
        transparent: true,
        opacity: 0,
        wireframe: false,
        depthWrite: false,
      })
    );
    this.crackOverlayMesh.visible = false;
    this.scene.add(this.crackOverlayMesh);

    this.ghostPreview = new GhostPreviewManager();
    this.scene.add(this.ghostPreview.group);

    this.loadChestsFromStorage();

    this.nukes = new NukeSystem(
      this.scene,
      this.world,
      (center, r1, r2, r3) => this.handleNuclearBlastEffects(center, r1, r2, r3),
      (msg) => this.callbacks.onToast(msg)
    );
    this.structuralPhysics = new StructuralPhysicsSystem(
      this.scene,
      this.world,
      (msg) => this.callbacks.onToast(msg)
    );

    this.updateAtmosphere(0.016);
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

  // === 20-SLOT PERSISTENT CHEST STORAGE (localStorage per coordinate x,y,z) ===
  public getChestKey(x: number, y: number, z: number): string {
    return `${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`;
  }

  private loadChestsFromStorage() {
    this.chestStorage.clear();
    try {
      const raw = localStorage.getItem(CHESTS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, ChestSlotEntry[]>;
      for (const [key, list] of Object.entries(parsed)) {
        if (Array.isArray(list)) {
          this.chestStorage.set(key, list.slice(0, MAX_CHEST_SLOTS));
        }
      }
    } catch {
      // Ignore malformed storage
    }
  }

  private persistChests() {
    try {
      const obj: Record<string, ChestSlotEntry[]> = {};
      for (const [k, v] of this.chestStorage.entries()) {
        if (v.length > 0) obj[k] = v.slice(0, MAX_CHEST_SLOTS);
      }
      localStorage.setItem(CHESTS_STORAGE_KEY, JSON.stringify(obj));
    } catch {
      // Ignore quota errors
    }
  }

  public getChestContents(chestKey: string): ChestSlotEntry[] {
    return this.chestStorage.get(chestKey) || [];
  }

  public depositItemToChest(chestKey: string, item: HotbarItem, amount = 1): boolean {
    const entries = [...(this.chestStorage.get(chestKey) || [])];
    let remaining = amount;

    for (const e of entries) {
      if (e.item.kind === item.kind && e.item.id === item.id && e.count < MAX_STACK_SIZE) {
        const add = Math.min(MAX_STACK_SIZE - e.count, remaining);
        e.count += add;
        remaining -= add;
        if (remaining <= 0) break;
      }
    }
    while (remaining > 0) {
      if (entries.length >= MAX_CHEST_SLOTS) {
        if (remaining === amount) {
          this.callbacks.onToast(`🧰 Cofre lleno (máximo ${MAX_CHEST_SLOTS} ranuras de ${MAX_STACK_SIZE})`);
          return false;
        }
        break;
      }
      const add = Math.min(MAX_STACK_SIZE, remaining);
      entries.push({ item: { ...item, count: undefined }, count: add });
      remaining -= add;
    }
    this.chestStorage.set(chestKey, entries);
    this.persistChests();
    return true;
  }

  // === 50-STACK CARGO TRUCK TRUNK (max 64 per stack) ===
  public openNearestTruckCargo() {
    const v =
      this.activeVehicle && this.activeVehicle.meta.cargoSlots
        ? this.activeVehicle
        : this.vehicles.find((veh) => veh.meta.cargoSlots && veh.position.distanceTo(this.playerPos) < 9);
    if (!v) {
      this.callbacks.onToast('🚚 Acércate a un Camión de Carga para abrir el baúl');
      return;
    }
    sfx.playButton();
    this.callbacks.onOpenTruckCargo(v);
  }

  public depositHotbarSlotToTruck(truck: LiveVehicle, hotbarIdx: number): boolean {
    const item = this.hotbar[hotbarIdx];
    if (!item) return false;
    const maxSlots = truck.meta.cargoSlots || TRUCK_CARGO_SLOTS;
    const bagKey = `${item.kind}:${item.id}`;
    const isSurv = this.settings.mode === 'supervivencia';
    const qty = isSurv
      ? Math.min(MAX_STACK_SIZE, Math.max(1, this.bag[bagKey] || item.count || 1))
      : Math.min(MAX_STACK_SIZE, Math.max(1, item.count || 1));

    let remaining = qty;
    for (const e of truck.cargo) {
      if (e.item.kind === item.kind && e.item.id === item.id && e.count < MAX_STACK_SIZE) {
        const add = Math.min(MAX_STACK_SIZE - e.count, remaining);
        e.count += add;
        remaining -= add;
        if (remaining <= 0) break;
      }
    }
    while (remaining > 0) {
      if (truck.cargo.length >= maxSlots) {
        if (remaining === qty) {
          this.callbacks.onToast(`🚚 Baúl del camión lleno (máximo ${maxSlots} stacks)`);
          return false;
        }
        break;
      }
      const add = Math.min(MAX_STACK_SIZE, remaining);
      truck.cargo.push({ item: { ...item, count: undefined }, count: add });
      remaining -= add;
    }

    const deposited = qty - remaining;
    if (isSurv && deposited > 0) {
      this.bag[bagKey] = Math.max(0, (this.bag[bagKey] || deposited) - deposited);
      if (this.bag[bagKey] <= 0) {
        delete this.bag[bagKey];
        this.hotbar[hotbarIdx] = null;
      } else {
        this.hotbar[hotbarIdx] = { ...item, count: Math.min(MAX_STACK_SIZE, this.bag[bagKey]) };
      }
    }
    this.saveProgress();
    this.emitSnapshot();
    return true;
  }

  public withdrawFromTruck(truck: LiveVehicle, slotIdx: number): boolean {
    if (slotIdx < 0 || slotIdx >= truck.cargo.length) return false;
    const [removed] = truck.cargo.splice(slotIdx, 1);
    this.giveItem(removed.item, removed.count);
    this.saveProgress();
    this.emitSnapshot();
    return true;
  }

  public setMiningHold(held: boolean) {
    this.miningHeld = held;
    if (!held) {
      this.miningProgress = 0;
      this.miningTargetKey = '';
      this.crackOverlayMesh.visible = false;
    }
  }

  public depositHotbarSlotToChest(chestKey: string, hotbarIdx: number): boolean {
    const item = this.hotbar[hotbarIdx];
    if (!item) return false;
    const bagKey = `${item.kind}:${item.id}`;
    const isSurv = this.settings.mode === 'supervivencia';
    const qty = isSurv ? Math.max(1, this.bag[bagKey] || item.count || 1) : Math.max(1, item.count || 1);

    if (!this.depositItemToChest(chestKey, item, qty)) return false;

    if (isSurv) {
      this.bag[bagKey] = Math.max(0, (this.bag[bagKey] || qty) - qty);
      if (this.bag[bagKey] <= 0) {
        delete this.bag[bagKey];
        this.hotbar[hotbarIdx] = null;
      } else {
        this.hotbar[hotbarIdx] = { ...item, count: this.bag[bagKey] };
      }
    }
    this.emitSnapshot();
    return true;
  }

  public withdrawFromChest(chestKey: string, slotIdx: number): boolean {
    const entries = [...(this.chestStorage.get(chestKey) || [])];
    if (slotIdx < 0 || slotIdx >= entries.length) return false;
    const [removed] = entries.splice(slotIdx, 1);
    if (entries.length > 0) this.chestStorage.set(chestKey, entries);
    else this.chestStorage.delete(chestKey);
    this.persistChests();

    this.giveItem(removed.item, removed.count);
    this.emitSnapshot();
    return true;
  }

  // === PLACEMENT ROTATION (0°, 90°, 180°, 270°) ===
  public rotatePlacement() {
    this.placementRotationSteps = ((this.placementRotationSteps + 1) % 4) as 0 | 1 | 2 | 3;
    sfx.playButton();
    const deg = this.placementRotationSteps * 90;
    this.callbacks.onToast(`↻ Rotación: ${deg}°`);
    this.emitSnapshot();
  }

  public applySettings(s: Partial<GameSettings>) {
    this.settings = { ...this.settings, ...s };
    sfx.volume = this.settings.volume;
    if (this.settings.mode === 'supervivencia') this.flying = false;
    if (this.settings.rainMode === 'on') this.raining = true;
    else if (this.settings.rainMode === 'off') this.raining = false;
    this.emitSnapshot();
  }

  public startNewWorld(settings: GameSettings, worldName = 'Mi Mundo') {
    this.currentWorldId = `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    this.currentWorldName = worldName.trim() || 'Mi Mundo';
    this.applySettings(settings);
    this.clearDynamicEntities();
    this.chestStorage.clear();
    this.persistChests();
    this.placementRotationSteps = 0;
    this.nukes.clearAll();
    this.activeEffects.clear();

    const numericSeed = seedFromString(settings.seedText);
    this.world.reset(numericSeed);
    this.world.ensureSpawnChunks(0, 0, Math.min(3, this.settings.renderDistance));

    const sy = this.world.getSurfaceY(0, 0);
    this.playerPos.set(0.5, sy, 0.5);
    this.playerVel.set(0, 0, 0);
    this.knockbackVel.set(0, 0, 0);
    this.yaw = -Math.PI / 2;
    this.pitch = -0.05;
    this.flying = false;
    this.isGrounded = true;
    this.health = 100;
    this.hunger = 100;
    this.daysPlayed = 1;
    this.timeOfDay = 0.15;
    this.raining = settings.rainMode === 'on';
    this.rainWeatherTimer = 65;

    // Krassman 2.1.0: Every new world starts with a COMPLETELY CLEAN/EMPTY hotbar & inventory!
    // (In Creative mode, the player opens the full catalog anytime to equip items.)
    this.hotbar = SURVIVAL_EMPTY_HOTBAR.map(() => null);
    this.bag = {};
    this.armor = { casco: 'none', pechera: 'none', pantalon: 'none', botas: 'none' };
    this.activeSlot = 0;

    // Spawn initial upright Villager, Modern Military (with shotgun) & Cow ahead in meadow!
    this.spawnNpcInternal('aldeano_herrero', new THREE.Vector3(6.5, this.world.getSurfaceY(6, -2), -2.5));
    this.spawnNpcInternal('militar_moderno', new THREE.Vector3(7.5, this.world.getSurfaceY(7, 2), 2.5));
    this.spawnAnimalInternal('vaca', new THREE.Vector3(9.5, this.world.getSurfaceY(9, -5), -5.0));
    this.spawnAnimalInternal('oveja', new THREE.Vector3(11.0, this.world.getSurfaceY(11, -3), -3.0));
    if (settings.difficulty !== 'pacifico') {
      this.spawnNpcInternal('saqueador', new THREE.Vector3(21.5, this.world.getSurfaceY(21, 6), 6.5));
    }

    this.paused = false;
    this.updateAtmosphere(0.016);
    this.saveProgress();
    this.emitSnapshot();
  }

  public async loadWorldById(worldId: string): Promise<boolean> {
    const data = await worldStorage.loadWorld(worldId);
    if (!data) return false;
    return this.applyLoadedWorldData(data, worldId);
  }

  private applyLoadedWorldData(data: SaveData200, worldId: string): boolean {
    try {
      if (
        data.version !== '2.0.0' &&
        data.version !== '2.1.0' &&
        data.version !== '2.2.0' &&
        data.version !== '2.3.0' &&
        data.version !== '3.0.0'
      ) {
        return false;
      }

      this.currentWorldId = data.worldId || worldId;
      this.currentWorldName = data.worldName || `Mundo (${data.settings?.seedText || 'Clásico'})`;

      this.clearDynamicEntities();
      this.nukes.clearAll();
      this.activeEffects.clear();

      this.applySettings(data.settings);
      this.world.reset(data.seed || 2002026);

      if (data.chests) {
        this.chestStorage.clear();
        for (const [k, v] of Object.entries(data.chests)) {
          if (Array.isArray(v)) this.chestStorage.set(k, v.slice(0, MAX_CHEST_SLOTS));
        }
      } else {
        this.loadChestsFromStorage();
      }

      if (Array.isArray(data.vaultBoxes)) {
        this.vaultBoxes = [...data.vaultBoxes];
      }

      if (Array.isArray(data.customBlocks)) {
        this.customBlocks = data.customBlocks.slice(0, MAX_CUSTOM_BLOCKS);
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
      if (Array.isArray(data.modifiedBlocks)) this.world.applySavedModifications(data.modifiedBlocks);
      if (Array.isArray(data.linkedBombs)) this.nukes.linkedBombs = data.linkedBombs;
      if (Array.isArray(data.nuclearHistory)) this.world.importNuclearHistory(data.nuclearHistory);
      this.toolDurability = data.toolDurability ? { ...data.toolDurability } : {};
      if (Array.isArray(data.customVehicles)) {
        for (const cvr of data.customVehicles) {
          const cv = restoreCustomVehicle(cvr);
          this.scene.add(cv.mesh);
          this.customVehicles.push(cv);
        }
      }

      this.daysPlayed = data.daysPlayed || 1;
      this.timeOfDay = typeof data.timeOfDay === 'number' ? data.timeOfDay : 0.16;
      this.raining = !!data.raining;
      this.health = data.health ?? 100;
      this.hunger = data.hunger ?? 100;
      if (Array.isArray(data.hotbar) && data.hotbar.length === 9) this.hotbar = data.hotbar;
      this.bag = data.bag || {};
      this.activeSlot = Math.max(0, Math.min(8, data.activeSlot || 0));
      if (data.armor) this.armor = data.armor;

      if (Array.isArray(data.furniture)) for (const f of data.furniture) this.restoreFurniture(f);
      if (Array.isArray(data.vaultDoors)) for (const vd of data.vaultDoors) this.restoreVaultDoor(vd);
      if (Array.isArray(data.vehicles)) {
        for (const vr of data.vehicles) {
          const meta = VEHICLE_CATALOG[vr.type];
          if (!meta) continue;
          const mesh = createVehicleMesh(vr.type);
          mesh.position.set(vr.x, vr.y, vr.z);
          mesh.rotation.y = vr.yaw;
          this.scene.add(mesh);
          this.vehicles.push({
            id: vr.id,
            type: vr.type,
            meta,
            mesh,
            position: new THREE.Vector3(vr.x, vr.y, vr.z),
            yaw: vr.yaw,
            speed: 0,
            fuel: vr.fuel ?? 100,
            nitroActive: false,
            nukeAmmo: vr.nukeAmmo ?? (meta.maxNukeAmmo || 0),
            cargo: Array.isArray(vr.cargo) ? vr.cargo.slice(0, TRUCK_CARGO_SLOTS) : [],
            passengerIds: [],
          });
        }
      }
      if (Array.isArray(data.npcs))
        for (const n of data.npcs) this.spawnNpcInternal(n.type, new THREE.Vector3(n.x, n.y, n.z), n.id, n.shotgun);
      if (Array.isArray(data.animals))
        for (const a of data.animals) this.spawnAnimalInternal(a.type, new THREE.Vector3(a.x, a.y, a.z), a.id);

      this.paused = false;
      this.updateAtmosphere(0.016);
      this.emitSnapshot();
      this.callbacks.onToast(`💾 "${this.currentWorldName}" cargado`);
      return true;
    } catch {
      return false;
    }
  }

  public saveProgress() {
    try {
      const chestsObj: Record<string, ChestSlotEntry[]> = {};
      for (const [k, v] of this.chestStorage.entries()) {
        if (v.length > 0) chestsObj[k] = v.slice(0, MAX_CHEST_SLOTS);
      }

      const save: SaveData200 = {
        version: '3.0.0',
        worldId: this.currentWorldId,
        worldName: this.currentWorldName,
        timestamp: Date.now(),
        seed: this.world.seed,
        settings: { ...this.settings },
        daysPlayed: this.daysPlayed,
        timeOfDay: this.timeOfDay,
        raining: this.raining,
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
        bag: this.bag,
        activeSlot: this.activeSlot,
        armor: this.armor,
        customBlocks: this.customBlocks,
        modifiedBlocks: this.world.exportModifications(),
        linkedBombs: this.nukes.linkedBombs,
        nuclearHistory: this.world.exportNuclearHistory(),
        toolDurability: { ...this.toolDurability },
        furniture: this.furnitureRecords,
        vaultDoors: this.vaultDoors.map((d) => d.record),
        vaultBoxes: this.vaultBoxes,
        chests: chestsObj,
        vehicles: this.vehicles.map((v) => ({
          id: v.id,
          type: v.type,
          x: v.position.x,
          y: v.position.y,
          z: v.position.z,
          yaw: v.yaw,
          fuel: v.fuel,
          nukeAmmo: v.nukeAmmo,
          cargo: v.cargo,
        })),
        customVehicles: this.customVehicles.map((cv) => exportCustomVehicleRecord(cv)),
        npcs: this.npcs.map((n) => ({
          id: n.id,
          type: n.type,
          x: n.position.x,
          y: n.position.y,
          z: n.position.z,
          shotgun: n.shotgun,
        })),
        animals: this.animals.map((a) => ({
          id: a.id,
          type: a.type,
          x: a.position.x,
          y: a.position.y,
          z: a.position.z,
        })),
      };
      void worldStorage.saveWorld(this.currentWorldId, this.currentWorldName, save);
    } catch {
      // Ignore quota errors
    }
  }

  private clearDynamicEntities() {
    for (const m of this.furnitureMeshes.values()) { this.scene.remove(m); disposeObject3D(m); }
    this.furnitureMeshes.clear();
    this.furnitureRecords = [];
    for (const d of this.vaultDoors) { this.scene.remove(d.group); disposeObject3D(d.group); }
    this.vaultDoors = [];
    this.vaultBoxes = [];
    for (const v of this.vehicles) { this.scene.remove(v.mesh); disposeObject3D(v.mesh); }
    this.vehicles = [];
    this.activeVehicle = null;
    for (const cv of this.customVehicles) { this.scene.remove(cv.mesh); disposeObject3D(cv.mesh); }
    this.customVehicles = [];
    this.activeCustomVehicle = null;
    for (const sm of this.siloMissiles) { this.scene.remove(sm); disposeObject3D(sm); }
    this.siloMissiles = [];
    this.structuralPhysics?.clearAll();
    this.toolDurability = {};
    for (const n of this.npcs) { this.scene.remove(n.mesh); disposeObject3D(n.mesh); }
    this.npcs = [];
    for (const a of this.animals) { this.scene.remove(a.mesh); disposeObject3D(a.mesh); }
    this.animals = [];
    for (const tr of this.tracers) { this.scene.remove(tr.line); tr.line.geometry.dispose(); }
    this.tracers = [];
  }

  public giveItem(item: HotbarItem, count = 1) {
    const key = `${item.kind}:${item.id}`;
    this.bag[key] = (this.bag[key] || 0) + count;
    // Auto-place in first matching or empty hotbar slot
    const existing = this.hotbar.findIndex((h) => h && h.kind === item.kind && h.id === item.id);
    if (existing >= 0) {
      this.hotbar[existing]!.count = Math.min(MAX_STACK_SIZE, this.bag[key]);
    } else {
      const emptyIdx = this.hotbar.findIndex((h) => h === null);
      if (emptyIdx >= 0) {
        this.hotbar[emptyIdx] = { ...item, count: Math.min(MAX_STACK_SIZE, this.bag[key]) };
      }
    }
    this.emitSnapshot();
  }

  public spawnSiloMissileProp(x: number, y: number, z: number) {
    const m = createSiloMissile3DMesh(false);
    m.position.set(x, y, z);
    this.scene.add(m);
    this.siloMissiles.push(m);
  }

  public activateCustomVehicleAt(seatPos: THREE.Vector3): boolean {
    const res = assembleCustomVehicle(this.world, seatPos, this.yaw);
    if ('error' in res) {
      this.callbacks.onToast(res.error);
      return false;
    }
    this.scene.add(res.mesh);
    this.customVehicles.push(res);
    this.activeCustomVehicle = res;
    sfx.playBuild();
    this.callbacks.onToast(`Vehículo activado (${res.blocks.length} bloques). ¡Conduce con WASD!`);
    this.saveProgress();
    this.emitSnapshot();
    return true;
  }

  public parkActiveCustomVehicle() {
    const cv = this.activeCustomVehicle || this.findNearestCustomVehicle(8);
    if (!cv) return;
    const count = parkCustomVehicleToBlocks(this.world, cv);
    this.scene.remove(cv.mesh);
    disposeObject3D(cv.mesh);
    this.customVehicles = this.customVehicles.filter((x) => x.id !== cv.id);
    if (this.activeCustomVehicle?.id === cv.id) {
      this.activeCustomVehicle = null;
      this.playerPos.set(cv.position.x + 2.5, this.world.getSurfaceY(cv.position.x + 2.5, cv.position.z) + 0.2, cv.position.z);
    }
    sfx.playBuild();
    this.callbacks.onToast(`Vehículo estacionado y convertido a ${count} bloques editables.`);
    this.saveProgress();
    this.emitSnapshot();
  }

  private findNearestCustomVehicle(maxDist: number): LiveCustomVehicle | null {
    let best: LiveCustomVehicle | null = null;
    let bestD = maxDist;
    for (const cv of this.customVehicles) {
      const d = cv.position.distanceTo(this.playerPos);
      if (d < bestD) { bestD = d; best = cv; }
    }
    return best;
  }

  /**
   * Synchronizes every hotbar slot count with this.bag in Survival mode,
   * removing any item whose bag quantity has dropped to 0!
   */
  public syncHotbarWithBag() {
    if (this.settings.mode !== 'supervivencia') return;
    for (let i = 0; i < this.hotbar.length; i++) {
      const item = this.hotbar[i];
      if (!item) continue;
      const key = `${item.kind}:${item.id}`;
      const qty = this.bag[key] || 0;
      if (qty <= 0) {
        delete this.bag[key];
        this.hotbar[i] = null;
      } else {
        item.count = Math.min(MAX_STACK_SIZE, qty);
      }
    }
  }

  /**
   * Strict Survival tool/weapon durability deduction!
   * Pickaxe/Axe: 40 uses; Shotguns: 24 shots. Breaks/consumes the item at 0!
   */
  private consumeToolDurability(toolId: ToolId) {
    if (this.settings.mode !== 'supervivencia') return;
    const maxUses = toolId in SHOTGUN_CATALOG ? 24 : 40;
    const key = `tool:${toolId}`;
    const cur = this.toolDurability[key] ?? maxUses;
    const next = cur - 1;
    if (next <= 0) {
      delete this.toolDurability[key];
      this.consumeEquippedOne();
      sfx.playBreak();
      this.callbacks.onToast(`¡${toolId.replace(/_/g, ' ')} se agotó / rompió!`);
    } else {
      this.toolDurability[key] = next;
    }
  }

  public canCraft(recipe: CraftingRecipe): boolean {
    if (this.settings.mode === 'creativo') return true;
    return recipe.ingredients.every((ing) => (this.bag[ing.key] || 0) >= ing.count);
  }

  public craftRecipe(recipe: CraftingRecipe): boolean {
    if (!this.canCraft(recipe)) {
      this.callbacks.onToast('Te faltan materiales para fabricar esto');
      return false;
    }
    if (this.settings.mode === 'supervivencia') {
      for (const ing of recipe.ingredients) {
        const nextQty = Math.max(0, (this.bag[ing.key] || 0) - ing.count);
        if (nextQty <= 0) delete this.bag[ing.key];
        else this.bag[ing.key] = nextQty;
      }
      this.syncHotbarWithBag();
    }
    this.giveItem(recipe.result, recipe.resultCount);
    const createdKey = `${recipe.result.kind}:${recipe.result.id}`;
    const equippedItem: HotbarItem = {
      ...recipe.result,
      count: this.settings.mode === 'supervivencia' ? Math.min(MAX_STACK_SIZE, this.bag[createdKey] || recipe.resultCount) : undefined,
    };
    this.equipItemToActiveSlot(equippedItem);
    sfx.playBuild();
    this.callbacks.onToast(`Fabricado: ${recipe.name}`);
    this.saveProgress();
    return true;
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

  /**
   * 34x34 Block Creator save logic (capacity = MAX_CUSTOM_BLOCKS = 20)
   */
  public saveCustomBlock(name: string, pixels: string[], slotIndex?: number): CustomBlockDef {
    const slot =
      slotIndex !== undefined
        ? Math.max(0, Math.min(MAX_CUSTOM_BLOCKS - 1, slotIndex))
        : this.customBlocks.length < MAX_CUSTOM_BLOCKS
        ? this.customBlocks.length
        : MAX_CUSTOM_BLOCKS - 1;
    const blockId = (BlockId.Custom1 + slot) as BlockId;
    const cleanName = name.trim() || `Mi Bloque ${slot + 1}`;
    const def: CustomBlockDef = {
      slot,
      blockId,
      name: cleanName,
      pixels: pixels.slice(0, 34 * 34),
      gridSize: 34,
    };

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
    this.callbacks.onToast(`🎨 ¡Bloque "${cleanName}" (${this.customBlocks.length}/${MAX_CUSTOM_BLOCKS}) guardado!`);
    return def;
  }

  /**
   * Returns true if block (x, y, z) is inside any registered Vault volume whose door is CLOSED/SEALED!
   * Guarantees 100% immunity for all blocks inside sealed Vaults against explosions, nukes & shockwaves.
   */
  public isBlockInsideSealedVault(x: number, y: number, z: number): boolean {
    for (const vb of this.vaultBoxes) {
      if (
        x >= vb.minX &&
        x <= vb.maxX &&
        y >= vb.minY &&
        y <= vb.maxY &&
        z >= vb.minZ &&
        z <= vb.maxZ
      ) {
        const cx = (vb.minX + vb.maxX) * 0.5;
        const cz = (vb.minZ + vb.maxZ) * 0.5;
        for (const vd of this.vaultDoors) {
          if (Math.hypot(vd.record.x - cx, vd.record.z - cz) < 28) {
            if (vd.record.open || vd.openProgress > 0.08) return false;
          }
        }
        return true;
      }
    }
    return false;
  }

  public isInsideSealedShelter(pos: THREE.Vector3): boolean {
    if (!this.world.hasVaultRoofOverhead(pos.x, pos.y, pos.z)) return false;
    // Check that any nearby Vault Door is closed!
    for (const vd of this.vaultDoors) {
      const d = Math.hypot(vd.record.x - pos.x, vd.record.z - pos.z);
      if (d < 26 && vd.record.open) return false;
    }
    return true;
  }

  private handleNuclearBlastEffects(center: THREE.Vector3, r1: number, r2: number, r3: number) {
    // Player check (up to 100-block shockwave!)
    const dp = this.playerPos.distanceTo(center);
    if (dp <= r3 && !this.isInsideSealedShelter(this.playerPos)) {
      if (dp <= r1 && this.settings.mode === 'supervivencia') {
        this.health = 0;
      } else if (dp <= r2) {
        this.applyStatusEffect('radiacion', 24);
        if (this.settings.mode === 'supervivencia') {
          const prox = Math.max(0, 1 - dp / r2);
          this.health -= Math.round(28 + prox * 34);
        }
      } else {
        // Outer shockwave (80..100 blocks): direct shockwave damage in Survival!
        if (this.settings.mode === 'supervivencia') {
          const prox = Math.max(0, 1 - (dp - r2) / Math.max(1, r3 - r2));
          this.health -= Math.round(14 + prox * 16);
        }
      }
      // Realistic shockwave pushback!
      const pushDir = this.playerPos.clone().sub(center).setY(0.35).normalize();
      this.knockbackVel.copy(pushDir.multiplyScalar(18 * Math.max(0.25, 1 - dp / (r3 + 4))));
    } else if (dp <= r3) {
      this.callbacks.onToast('🛡️ ¡El Refugio cerrado bloqueó la onda expansiva y la radiación!');
    }

    // NPCs within 100 blocks: inside closed shelter = 100% SAFE; exposed units take real shockwave/radiation damage!
    let mutatedCount = 0;
    let injuredCount = 0;
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const n = this.npcs[i];
      const d = n.position.distanceTo(center);
      if (d > r3 || this.isInsideSealedShelter(n.position)) continue;

      if (d <= r1) {
        n.hp = 0;
      } else if (d <= r2) {
        const roll = Math.random();
        if (roll < 0.4) {
          n.hp = 0; // dies from radiation / blast
        } else if (roll < 0.72 && n.type !== 'mutante_irradiado') {
          // Mutates into Irradiated Mutant!
          const oldPos = n.position.clone();
          this.scene.remove(n.mesh);
          disposeObject3D(n.mesh);
          this.npcs.splice(i, 1);
          this.spawnNpcInternal('mutante_irradiado', oldPos);
          mutatedCount++;
        } else {
          n.hp -= 35;
          this.updateNpcHpBar(n);
          injuredCount++;
        }
      } else {
        // Shockwave zone (80..100 blocks): damages some exposed units!
        if (Math.random() < 0.65) {
          n.hp -= 25 + Math.random() * 25;
          this.updateNpcHpBar(n);
          injuredCount++;
        }
      }
    }
    if (mutatedCount > 0) {
      this.callbacks.onToast(`☢️ ¡${mutatedCount} persona(s) expuesta(s) mutaron por la radiación!`);
    } else if (injuredCount > 0) {
      this.callbacks.onToast(`💨 ¡La onda expansiva alcanzó a ${injuredCount} unidad(es) expuesta(s)!`);
    }

    // Animals in blast
    for (const a of this.animals) {
      const d = a.position.distanceTo(center);
      if (d <= r2 && !this.isInsideSealedShelter(a.position)) a.hp = 0;
    }
  }

  public confirmRemoteDetonation() {
    const count = this.nukes.detonateAllLinkedBombs();
    if (count > 0) {
      this.callbacks.onToast(`💥 ¡${count} Bomba(s) Nuclear(es) detonada(s) remotamente!`);
    }
    this.emitSnapshot();
  }

  public launchSiloMissileTo(siloPos: THREE.Vector3, targetX: number, targetZ: number) {
    const ty = this.world.getSurfaceY(targetX, targetZ);
    const start = siloPos.clone().add(new THREE.Vector3(0, 1.5, -3));
    this.nukes.launchMissile(start, new THREE.Vector3(targetX, ty, targetZ));
  }

  public isVehicleLanded(v: LiveVehicle | null): boolean {
    if (!v) return false;
    if (v.meta.domain !== 'air') return true;
    const groundY = this.world.getSurfaceY(v.position.x, v.position.z);
    return v.position.y <= groundY + 1.5;
  }

  public dropNuclearBombFromPlane() {
    const v = this.activeVehicle;
    if (!v || !v.meta.canDropNuke) return;
    if (v.nukeAmmo <= 0) {
      this.callbacks.onToast('☢️ Avión vacío: aterriza en tierra y toca "Recargar Bomba Nuclear"');
      return;
    }
    v.nukeAmmo = 0;
    const p = v.position;
    const sy = this.world.getSurfaceY(p.x, p.z);
    this.nukes.placeLinkedNuclearBomb(new THREE.Vector3(p.x, sy, p.z));
    this.callbacks.onToast('☢️ ¡Bomba soltada (0/1)! Aterriza para recargar otra bomba nuclear.');
    this.emitSnapshot();
  }

  public reloadNuclearPlaneBomb() {
    const v = this.activeVehicle;
    if (!v || !v.meta.canDropNuke) return;
    if (!this.isVehicleLanded(v)) {
      this.callbacks.onToast('✈️ Debes aterrizar primero para recargar la bomba nuclear');
      return;
    }
    if (v.nukeAmmo >= (v.meta.maxNukeAmmo || 1)) {
      this.callbacks.onToast('☢️ El Avión Nuclear ya está cargado (1/1)');
      return;
    }
    if (this.settings.mode === 'supervivencia') {
      const key = 'nuke:bomba_nuclear';
      if ((this.bag[key] || 0) < 1) {
        this.callbacks.onToast('⚠️ Necesitas 1 Bomba Nuclear en tu inventario para recargar');
        return;
      }
      this.bag[key] = Math.max(0, (this.bag[key] || 1) - 1);
    }
    v.nukeAmmo = 1;
    sfx.playBuild();
    this.callbacks.onToast('☢️ ¡Bomba Nuclear recargada en el avión (1/1)!');
    this.saveProgress();
    this.emitSnapshot();
  }

  /**
   * Boards nearby allied NPCs (villagers/military) into Bus, Car, Passenger Plane or Cargo Truck,
   * OR disembarks all mounted passengers cleanly beside the vehicle!
   */
  public toggleVehiclePassengers() {
    const v = this.activeVehicle || this.findNearestVehicle(9);
    if (!v || v.meta.maxPassengers <= 0) return;

    if (v.passengerIds.length > 0) {
      // Disembark all mounted passengers cleanly beside the vehicle
      let count = 0;
      const rightX = Math.cos(v.yaw);
      const rightZ = -Math.sin(v.yaw);
      for (let i = 0; i < v.passengerIds.length; i++) {
        const npc = this.npcs.find((n) => n.id === v.passengerIds[i]);
        if (npc) {
          const ex = v.position.x + rightX * (2.6 + (i % 3) * 0.9);
          const ez = v.position.z + rightZ * (2.6 + Math.floor(i / 3) * 0.9);
          const ey = this.world.getSurfaceY(ex, ez);
          npc.mountedVehicleId = undefined;
          npc.seatIndex = undefined;
          npc.position.set(ex, ey, ez);
          npc.targetPos.set(ex, ey, ez);
          npc.mesh.position.set(ex, ey, ez);
          npc.mesh.rotation.set(0, npc.yaw, 0);
          count++;
        }
      }
      v.passengerIds = [];
      sfx.playButton();
      this.callbacks.onToast(`👥 ${count} pasajero(s) bajaron de ${v.meta.name}`);
      this.emitSnapshot();
      return;
    }

    // Board nearby allied NPCs within 16 blocks!
    let boarded = 0;
    for (const n of this.npcs) {
      if (v.passengerIds.length >= v.meta.maxPassengers) break;
      if (n.hp <= 0 || n.mountedVehicleId) continue;
      if (n.meta.faction !== 'aldeano' && n.meta.faction !== 'militar') continue;
      if (n.position.distanceTo(v.position) <= 16) {
        const seatIdx = v.passengerIds.length;
        v.passengerIds.push(n.id);
        n.mountedVehicleId = v.id;
        n.seatIndex = seatIdx;
        n.sleeping = false;
        n.sleepBadge.visible = false;
        boarded++;
      }
    }
    sfx.playButton();
    if (boarded > 0) {
      this.callbacks.onToast(`👥 ¡${boarded} persona(s) subieron a ${v.meta.name}!`);
    } else {
      this.callbacks.onToast('👥 Acerca el vehículo a aldeanos o militares para subirlos');
    }
    this.emitSnapshot();
  }

  public applyStatusEffect(id: StatusEffectId, duration: number) {
    if (id === 'radiacion' && (this.hasAntiRadiationArmor() || this.isInsideSealedShelter(this.playerPos))) return;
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
      this.callbacks.onToast(this.flying ? '🪽 Modo Vuelo Ágil activado' : '👟 Modo Tierra');
      this.lastUpTapTime = 0;
      this.emitSnapshot();
    } else {
      this.lastUpTapTime = now;
    }
  }

  public lookBy(dx: number, dy: number) {
    this.yaw -= dx * 0.0052;
    this.pitch = Math.max(-1.32, Math.min(1.32, this.pitch - dy * 0.0044));
  }

  private getLookDirection(): THREE.Vector3 {
    const dir = new THREE.Vector3(0, 0, -1);
    dir.applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')).normalize();
    return dir;
  }

  public performUseOrPlace() {
    if (this.paused) return;
    sfx.unlock();

    if (this.activeVehicle) {
      if (this.activeVehicle.meta.canDropNuke) this.dropNuclearBombFromPlane();
      return;
    }

    const eye = this.playerPos.clone().add(new THREE.Vector3(0, 1.55, 0));
    const dir = this.getLookDirection();

    // 1. Check interactive Vault Gear Door
    for (const vd of this.vaultDoors) {
      const dc = new THREE.Vector3(vd.record.x, vd.record.y + 1.6, vd.record.z);
      const toD = dc.clone().sub(eye);
      if (toD.length() < 6.5 && toD.normalize().dot(dir) > 0.85) {
        vd.record.open = !vd.record.open;
        sfx.playVaultDoor();
        this.callbacks.onToast(
          vd.record.open
            ? `⚙️ Refugio ${vd.record.vaultNumber}: Retrayendo y rodando compuerta...`
            : `⚙️ Refugio ${vd.record.vaultNumber}: Sellando compuerta blindada...`
        );
        return;
      }
    }

    // 2. Check interactive Furniture (Bed, Shelter Control Console, Silo Launch Console, Crafting Tables!)
    for (const rec of this.furnitureRecords) {
      const fp = new THREE.Vector3(rec.x, rec.y + 0.75, rec.z);
      const toF = fp.clone().sub(eye);
      if (toF.length() < 5.2 && toF.normalize().dot(dir) > 0.86) {
        if (rec.type === 'consola_control') {
          // Find nearest Vault Door and toggle it open/closed!
          let bestDoor: LiveVaultDoor | null = null;
          let bestDist = 28;
          for (const vd of this.vaultDoors) {
            const d = Math.hypot(vd.record.x - rec.x, vd.record.z - rec.z);
            if (d < bestDist) {
              bestDist = d;
              bestDoor = vd;
            }
          }
          if (bestDoor) {
            bestDoor.record.open = !bestDoor.record.open;
            sfx.playVaultDoor();
            this.callbacks.onToast(
              bestDoor.record.open
                ? `🎛️ Consola Refugio ${bestDoor.record.vaultNumber}: Abriendo compuerta blindada...`
                : `🎛️ Consola Refugio ${bestDoor.record.vaultNumber}: Cerrando y sellando refugio...`
            );
          } else {
            sfx.playButton();
            this.callbacks.onToast('🎛️ Consola de Refugio: Sin compuerta blindada conectada cerca');
          }
          return;
        }
        if (isBedFurniture(rec.type)) {
          if (this.isNight()) {
            // Strict 1-to-1 bed occupancy: check if an NPC is already sleeping in this bed!
            const occupied = this.npcs.some((n) => n.bedId === rec.id && n.sleeping);
            if (occupied) {
              this.callbacks.onToast('Esta cama ya está ocupada por otra persona');
              return;
            }
            this.timeOfDay = 0.04; // Sunrise!
            this.daysPlayed++;
            this.health = 100;
            sfx.playDrink();
            this.callbacks.onToast(`¡Dormiste hasta el amanecer! Día ${this.daysPlayed}`);
          } else {
            this.callbacks.onToast('Solo puedes dormir durante la noche');
          }
          return;
        }
        if (rec.type === 'consola_silo') {
          this.callbacks.onOpenSiloConsole(new THREE.Vector3(rec.x, rec.y, rec.z));
          return;
        }
        if (rec.type === 'cofre') {
          sfx.playButton();
          this.callbacks.onOpenChest(this.getChestKey(rec.x, rec.y, rec.z), rec);
          return;
        }
        if (rec.type === 'mesa_trabajo') {
          this.callbacks.onOpenCraftingTab('basico');
          return;
        }
        if (rec.type === 'mesa_ingenieria') {
          this.callbacks.onOpenCraftingTab('avanzado');
          return;
        }
      }
    }

    const hit = this.world.raycast(eye, dir, 8.5, false);

    // 3. Toggle 2-block-tall wooden Door OR open dedicated Crafting Table block!
    if (hit && this.isDoorBlock(hit.blockId)) {
      this.toggleDoorAt(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z);
      sfx.playButton();
      return;
    }
    if (hit && hit.blockId === BlockId.CraftingTable) {
      sfx.playButton();
      this.callbacks.onOpenCraftingTab('basico');
      return;
    }
    if (hit && hit.blockId === BlockId.VehicleSeat) {
      sfx.playButton();
      this.callbacks.onOpenCustomVehiclePrompt(hit.blockPos.clone());
      return;
    }

    const item = this.hotbar[this.activeSlot];
    if (!item) {
      // Empty hand in Survival -> punch/attack or break!
      if (!this.tryMeleeAttack(eye, dir, 18)) {
        this.performBreak();
      }
      return;
    }

    // 4. Tools, Shotguns, Remote Detonator, 8 Buckets, Seeds & Food
    if (item.kind === 'tool') {
      this.useToolItem(item.id as ToolId, eye, dir, hit);
      return;
    }

    // 5. Nuclear Bombs (Remote Detonator mandatory!) & TNT & Missile
    if (item.kind === 'nuke') {
      const nId = item.id as NukeId;
      if (nId === 'misil_nuclear') {
        const start = this.playerPos.clone().add(new THREE.Vector3(0, 2.2, 0));
        const target = hit ? hit.blockPos.clone().addScalar(0.5) : this.playerPos.clone().addScaledVector(dir, 28);
        target.y = this.world.getSurfaceY(target.x, target.z);
        this.nukes.launchMissile(start, target);
      } else if (nId === 'bomba_nuclear') {
        const pos = hit ? hit.placePos : this.playerPos.clone().addScaledVector(dir, 4);
        this.nukes.placeLinkedNuclearBomb(pos);
      } else {
        const pos = hit ? hit.placePos : this.playerPos.clone().addScaledVector(dir, 4);
        this.nukes.armClassicTNT(pos);
      }
      if (this.settings.mode === 'supervivencia') this.consumeEquippedOne();
      return;
    }

    // 6. Vehicles
    if (item.kind === 'vehicle') {
      this.spawnVehicle(item.id as VehicleId, hit ? hit.placePos : null);
      if (this.settings.mode === 'supervivencia') this.consumeEquippedOne();
      return;
    }

    // 7. Upright Human NPCs — placed EXACTLY centered on top of the pointed block (x+0.5, y+1, z+0.5)!
    if (item.kind === 'npc') {
      let spawnPos: THREE.Vector3;
      if (hit) {
        const topX = Math.floor(hit.blockPos.x);
        const topY = Math.floor(hit.blockPos.y) + 1;
        const topZ = Math.floor(hit.blockPos.z);
        if (!this.world.isSolid(topX, topY, topZ) && !this.world.isSolid(topX, topY + 1, topZ)) {
          spawnPos = new THREE.Vector3(topX + 0.5, topY, topZ + 0.5);
        } else {
          spawnPos = new THREE.Vector3(
            Math.floor(hit.placePos.x) + 0.5,
            Math.floor(hit.placePos.y),
            Math.floor(hit.placePos.z) + 0.5
          );
        }
      } else {
        const fwdPos = this.playerPos
          .clone()
          .addScaledVector(new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), 3.5);
        const fx = Math.floor(fwdPos.x);
        const fz = Math.floor(fwdPos.z);
        spawnPos = new THREE.Vector3(fx + 0.5, this.world.getSurfaceY(fx, fz), fz + 0.5);
      }
      const faceYaw = Math.atan2(this.playerPos.x - spawnPos.x, this.playerPos.z - spawnPos.z);
      this.spawnNpcInternal(item.id as NpcId, spawnPos, undefined, undefined, faceYaw);
      sfx.playBuild();
      this.callbacks.onToast(`${NPC_CATALOG[item.id as NpcId].icon} ${NPC_CATALOG[item.id as NpcId].name} colocado`);
      return;
    }

    // 8. Classic Articulated Animals
    if (item.kind === 'animal') {
      const pos = hit
        ? new THREE.Vector3(Math.floor(hit.blockPos.x) + 0.5, Math.floor(hit.blockPos.y) + 1, Math.floor(hit.blockPos.z) + 0.5)
        : this.playerPos.clone().addScaledVector(new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), 3.5);
      if (!hit) pos.y = this.world.getSurfaceY(pos.x, pos.z);
      this.spawnAnimalInternal(item.id as AnimalId, pos);
      sfx.playBuild();
      this.callbacks.onToast(`${ANIMAL_CATALOG[item.id as AnimalId].icon} ${ANIMAL_CATALOG[item.id as AnimalId].name} colocado`);
      return;
    }

    // 9. Complete Buildings, Silos & Fallout Shelters (Vaults open 58-number Selector!)
    if (item.kind === 'structure') {
      const sId = item.id as StructureId;
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const base = hit ? hit.placePos.clone() : this.playerPos.clone().addScaledVector(forward, 8);
      const sy = hit ? Math.floor(hit.placePos.y) : this.world.getSurfaceY(base.x, base.z);
      const rotSteps = this.placementRotationSteps;

      const doStamp = (chosenVaultNum?: number) => {
        const nearbyVaultNums = new Set<number>();
        for (const vd of this.vaultDoors) {
          if (Math.hypot(vd.record.x - base.x, vd.record.z - base.z) < 280) {
            nearbyVaultNums.add(vd.record.vaultNumber);
          }
        }
        const res = stampStructure(
          sId,
          base.x,
          sy,
          base.z,
          (x, y, z, b) => this.world.setBlock(x, y, z, b, true, false),
          this.world.seed,
          rotSteps,
          nearbyVaultNums,
          chosenVaultNum
        );
        this.world.flushDirtyChunks();
        for (const f of res.furnitureToAdd) {
          this.restoreFurniture({ id: `sf_${Date.now()}_${Math.random()}`, type: f.type, x: f.x, y: f.y, z: f.z, rotY: f.rotY });
        }
        if (res.chestsLoot) {
          for (const cl of res.chestsLoot) {
            const key = this.getChestKey(cl.x, cl.y, cl.z);
            this.chestStorage.set(
              key,
              cl.entries.slice(0, MAX_CHEST_SLOTS).map((e) => ({
                item: { ...e.item },
                count: Math.min(MAX_STACK_SIZE, e.count),
              }))
            );
          }
          this.persistChests();
        }
        if (res.vaultBox) {
          this.vaultBoxes.push(res.vaultBox);
        }
        for (const vd of res.vaultDoorsToAdd) {
          this.restoreVaultDoor({
            id: `vd_${Date.now()}_${Math.random()}`,
            vaultNumber: vd.vaultNumber,
            x: vd.x,
            y: vd.y,
            z: vd.z,
            rotY: vd.rotY,
            open: false,
          });
        }
        for (const a of res.animalsToAdd) this.spawnAnimalInternal(a.type, new THREE.Vector3(a.x, a.y, a.z));
        for (const n of res.npcsToAdd) this.spawnNpcInternal(n.type, new THREE.Vector3(n.x, n.y, n.z));
        if (res.siloMissilesToAdd) {
          for (const sm of res.siloMissilesToAdd) this.spawnSiloMissileProp(sm.x, sm.y, sm.z);
        }
        if (this.settings.mode === 'supervivencia') this.consumeEquippedOne();
        sfx.playBuild();
        const vTag = chosenVaultNum !== undefined ? ` #${chosenVaultNum}` : '';
        this.callbacks.onToast(`${STRUCTURE_CATALOG[sId].icon} ${STRUCTURE_CATALOG[sId].name}${vTag} colocado (${rotSteps * 90}°)`);
        this.saveProgress();
      };

      if (sId === 'refugio_subterraneo' || sId === 'refugio_abandonado' || sId === 'puerta_refugio') {
        this.callbacks.onSelectVaultNumber((chosenNum) => doStamp(chosenNum));
      } else {
        doStamp();
      }
      return;
    }

    // 10. Furniture & Consoles (with exact 90° Rotation matching Ghost Preview!)
    if (item.kind === 'furniture') {
      const fId = item.id as FurnitureId;
      const pos = hit ? hit.placePos : this.playerPos.clone().addScaledVector(new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), 3);
      this.restoreFurniture({
        id: `f_${Date.now()}_${Math.random()}`,
        type: fId,
        x: Math.floor(pos.x) + 0.5,
        y: Math.floor(pos.y),
        z: Math.floor(pos.z) + 0.5,
        rotY: this.placementRotationSteps * (Math.PI / 2),
      });
      if (this.settings.mode === 'supervivencia') this.consumeEquippedOne();
      sfx.playBuild();
      this.saveProgress();
      return;
    }

    // 11. Blocks (2-block-tall Doors place both bottom & top halves!)
    if (item.kind === 'block' && item.blockId && hit) {
      const p = hit.placePos;
      if (
        Math.hypot(p.x + 0.5 - this.playerPos.x, p.z + 0.5 - this.playerPos.z) < 0.72 &&
        p.y >= Math.floor(this.playerPos.y) &&
        p.y <= Math.floor(this.playerPos.y + 1.6)
      ) {
        return;
      }
      if (item.blockId === BlockId.DoorClosed) {
        if (this.world.getBlock(p.x, p.y + 1, p.z) !== BlockId.Air) {
          this.callbacks.onToast('🚪 Se necesitan 2 bloques de altura libres para colocar la puerta');
          return;
        }
        this.world.setBlock(p.x, p.y, p.z, BlockId.DoorClosed, true, false);
        this.world.setBlock(p.x, p.y + 1, p.z, BlockId.DoorClosedTop, true, true);
      } else {
        this.world.setBlock(p.x, p.y, p.z, item.blockId);
      }
      sfx.playBuild();
      if (this.settings.mode === 'supervivencia') {
        this.consumeEquippedOne();
      }
    }
  }

  private isDoorBlock(b: BlockId): boolean {
    return (
      b === BlockId.DoorClosed ||
      b === BlockId.DoorOpen ||
      b === BlockId.DoorClosedTop ||
      b === BlockId.DoorOpenTop
    );
  }

  private toggleDoorAt(x: number, y: number, z: number, forceOpen?: boolean) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const b = this.world.getBlock(ix, iy, iz);
    if (!this.isDoorBlock(b)) return;
    const isTop = b === BlockId.DoorClosedTop || b === BlockId.DoorOpenTop;
    const baseY = isTop ? iy - 1 : iy;
    const curBot = this.world.getBlock(ix, baseY, iz);
    const currentlyOpen = curBot === BlockId.DoorOpen || b === BlockId.DoorOpenTop;
    const nextOpen = forceOpen !== undefined ? forceOpen : !currentlyOpen;
    this.world.setBlock(ix, baseY, iz, nextOpen ? BlockId.DoorOpen : BlockId.DoorClosed, true, false);
    this.world.setBlock(ix, baseY + 1, iz, nextOpen ? BlockId.DoorOpenTop : BlockId.DoorClosedTop, true, true);
  }

  private useToolItem(
    toolId: ToolId,
    eye: THREE.Vector3,
    dir: THREE.Vector3,
    hit: ReturnType<InfiniteVoxelWorld['raycast']>
  ) {
    // 1. Remote Nuclear Detonator!
    if (toolId === 'detonador_nuclear') {
      sfx.playDetonatorBeep();
      if (this.nukes.linkedBombs.length === 0) {
        this.callbacks.onToast('📟 Detonador Nuclear: 0 bombas nucleares vinculadas');
      } else {
        this.callbacks.onRequestDetonatorConfirm(this.nukes.linkedBombs.length);
      }
      return;
    }

    // 2. Shotguns!
    if (toolId in SHOTGUN_CATALOG) {
      this.firePlayerShotgun(toolId as ShotgunId, eye, dir);
      return;
    }

    // 3. Untouched Jugo de Manzana!
    if (toolId === 'beber_jugo') {
      this.hunger = Math.min(100, this.hunger + 35);
      this.health = Math.min(100, this.health + 25);
      this.activeEffects.delete('hambre');
      sfx.playDrink();
      this.callbacks.onToast('¡Bebiste Jugo de Manzana! (+Hambre +Vida)');
      if (hit && this.input.down) {
        // Pour AppleJuice liquid if crouching!
        this.world.setBlock(hit.placePos.x, hit.placePos.y, hit.placePos.z, BlockId.AppleJuice);
      }
      if (this.settings.mode === 'supervivencia') this.consumeEquippedOne();
      this.emitSnapshot();
      return;
    }

    // 4. Empty Bucket: milk cows OR scoop any of the 8 liquids!
    if (toolId === 'cubo_vacio') {
      for (const a of this.animals) {
        if (a.type === 'vaca') {
          const toCow = a.position.clone().add(new THREE.Vector3(0, 0.7, 0)).sub(eye);
          if (toCow.length() < 4.8 && toCow.normalize().dot(dir) > 0.84) {
            sfx.playDrink();
            this.equipItemToActiveSlot({ kind: 'tool', id: 'cubo_leche', name: 'Cubo de Leche', icon: '🥛' });
            this.callbacks.onToast('🐄🥛 ¡Ordeñaste la vaca y obtuviste un Cubo de Leche!');
            return;
          }
        }
      }
      const liqHit = this.world.raycast(eye, dir, 7.5, true);
      if (liqHit && BLOCK_CATALOG[liqHit.blockId]?.liquid) {
        const bucketMatch = BUCKET_ITEMS.find((b) => b.liquidBlock === liqHit.blockId);
        if (bucketMatch) {
          this.world.setBlock(liqHit.blockPos.x, liqHit.blockPos.y, liqHit.blockPos.z, BlockId.Air);
          sfx.playSplash();
          this.equipItemToActiveSlot({ kind: 'tool', id: bucketMatch.id, name: bucketMatch.name, icon: bucketMatch.icon });
          this.callbacks.onToast(`🪣 Recogiste ${bucketMatch.name}`);
          return;
        }
      }
      this.callbacks.onToast('🪣 Apunta a un líquido o a una Vaca para usar el cubo');
      return;
    }

    // 5. Milk Bucket: drink to cure all negative status effects OR pour!
    if (toolId === 'cubo_leche') {
      if (this.activeEffects.size > 0 || !hit) {
        this.activeEffects.clear();
        sfx.playDrink();
        this.callbacks.onToast('🥛 ¡Bebiste Leche fresca! Todos los efectos negativos limpiados.');
        if (this.settings.mode === 'supervivencia') {
          this.equipItemToActiveSlot({ kind: 'tool', id: 'cubo_vacio', name: 'Cubo Vacío', icon: '🪣' });
        }
        this.emitSnapshot();
        return;
      }
    }

    // 6. Pour any of the 8 Liquid Buckets (and refuel vehicles with Gasoline!)
    const bucket = BUCKET_ITEMS.find((b) => b.id === toolId);
    if (bucket && bucket.liquidBlock) {
      if (bucket.id === 'cubo_gasolina') {
        const nearV = this.findNearestVehicle(5.5);
        if (nearV) {
          nearV.fuel = 100;
          sfx.playDrink();
          if (this.settings.mode === 'supervivencia') {
            this.replaceEquippedWithEmptyBucket();
          }
          this.callbacks.onToast(`¡${nearV.meta.name} recargado al 100%!`);
          return;
        }
      }
      if (!hit) return;
      const p = hit.placePos;
      this.world.setBlock(p.x, p.y, p.z, bucket.liquidBlock);
      sfx.playSplash();
      if (bucket.liquidBlock === BlockId.RadioactiveLiquid) {
        this.world.irradiatePatch(p.x, p.y, p.z, 3);
      }
      if (this.settings.mode === 'supervivencia') {
        this.replaceEquippedWithEmptyBucket();
      }
      return;
    }

    // 7. Plant 5 Crops or Apple Tree Sapling!
    const seed = CROP_SEEDS.find((s) => s.id === toolId);
    if (seed && hit) {
      if (seed.id === 'brote_manzana') {
        stampStructure('arbol_manzana', hit.placePos.x, hit.placePos.y, hit.placePos.z, (x, y, z, b) =>
          this.world.setBlock(x, y, z, b, true, false)
        );
        this.world.flushDirtyChunks();
        if (this.settings.mode === 'supervivencia') this.consumeEquippedOne();
        sfx.playBuild();
        this.callbacks.onToast('¡Árbol de Manzana plantado!');
        return;
      }
      if (seed.stage1Block) {
        this.world.setBlock(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z, BlockId.Farmland);
        this.world.setBlock(hit.blockPos.x, hit.blockPos.y + 1, hit.blockPos.z, seed.stage1Block);
        if (this.settings.mode === 'supervivencia') this.consumeEquippedOne();
        sfx.playBuild();
        this.callbacks.onToast(`Sembraste ${seed.name}`);
        return;
      }
    }

    // 8. Eat Food Items!
    const food = FOOD_ITEMS.find((f) => f.id === toolId);
    if (food) {
      this.hunger = Math.min(100, this.hunger + food.hunger);
      this.health = Math.min(100, this.health + food.hp);
      this.activeEffects.delete('hambre');
      sfx.playDrink();
      this.callbacks.onToast(`${food.icon} Comiste ${food.name} (+${food.hunger} Hambre)`);
      if (this.settings.mode === 'supervivencia') this.consumeEquippedOne();
      this.emitSnapshot();
      return;
    }

    // 9. Pickaxe / Axe -> attack or mine
    if (!this.tryMeleeAttack(eye, dir, 28)) {
      this.performBreak();
    }
  }

  private firePlayerShotgun(shotgunId: ShotgunId, eye: THREE.Vector3, dir: THREE.Vector3) {
    if (this.playerShotCooldown > 0) return;
    const cfg = SHOTGUN_CATALOG[shotgunId];
    this.playerShotCooldown = cfg.cooldown;
    sfx.playShotgun(shotgunId === 'escopeta_pesada' || shotgunId === 'escopeta_doble');
    this.consumeToolDurability(shotgunId);

    // Check hit against any NPC or Animal (player can attack all NPCs!)
    let hitTarget = false;
    for (const n of this.npcs) {
      const center = n.position.clone().add(new THREE.Vector3(0, 1.0, 0));
      const toN = center.clone().sub(eye);
      const dist = toN.length();
      if (dist < 22 && toN.normalize().dot(dir) > 0.92) {
        n.hp -= cfg.damage;
        n.sleeping = false;
        this.updateNpcHpBar(n);
        this.spawnTracer(eye.clone().add(new THREE.Vector3(0.2, -0.15, 0)), center, 0xfacc15);
        hitTarget = true;
        break;
      }
    }

    if (!hitTarget) {
      for (const a of this.animals) {
        const center = a.position.clone().add(new THREE.Vector3(0, 0.6, 0));
        const toA = center.clone().sub(eye);
        if (toA.length() < 20 && toA.normalize().dot(dir) > 0.91) {
          a.hp -= cfg.damage;
          this.spawnTracer(eye.clone().add(new THREE.Vector3(0.2, -0.15, 0)), center, 0xfacc15);
          hitTarget = true;
          break;
        }
      }
    }

    if (!hitTarget) {
      this.spawnTracer(eye.clone().add(new THREE.Vector3(0.2, -0.15, 0)), eye.clone().addScaledVector(dir, 18), 0xfef08a);
    }
  }

  private tryMeleeAttack(eye: THREE.Vector3, dir: THREE.Vector3, dmg: number): boolean {
    for (const n of this.npcs) {
      const toN = n.position.clone().add(new THREE.Vector3(0, 1.0, 0)).sub(eye);
      if (toN.length() < 4.0 && toN.normalize().dot(dir) > 0.86) {
        n.hp -= dmg;
        n.sleeping = false;
        this.updateNpcHpBar(n);
        sfx.playBreak();
        return true;
      }
    }
    return false;
  }

  private updateNpcHpBar(n: LiveNpc) {
    if (n.hp < n.maxHp && n.hp > 0) {
      n.hpBarBg.visible = true;
      n.hpBarFill.visible = true;
      const ratio = Math.max(0.05, n.hp / n.maxHp);
      n.hpBarFill.scale.x = ratio;
    } else {
      n.hpBarBg.visible = false;
      n.hpBarFill.visible = false;
    }
  }

  private spawnTracer(start: THREE.Vector3, end: THREE.Vector3, color: number) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color }));
    this.scene.add(line);
    this.tracers.push({ line, age: 0 });
  }

  private replaceEquippedWithEmptyBucket() {
    this.consumeEquippedOne();
    this.giveItem({ kind: 'tool', id: 'cubo_vacio', name: 'Cubo Vacío', icon: 'cubo_vacio' }, 1);
    if (!this.hotbar[this.activeSlot]) {
      this.equipItemToActiveSlot({ kind: 'tool', id: 'cubo_vacio', name: 'Cubo Vacío', icon: 'cubo_vacio', count: this.bag['tool:cubo_vacio'] || 1 });
    }
  }

  private consumeEquippedOne() {
    const cur = this.hotbar[this.activeSlot];
    if (!cur) return;
    const key = `${cur.kind}:${cur.id}`;
    const nextQty = Math.max(0, (this.bag[key] ?? cur.count ?? 1) - 1);
    if (nextQty <= 0) {
      delete this.bag[key];
      this.hotbar[this.activeSlot] = null;
    } else {
      this.bag[key] = nextQty;
      cur.count = Math.min(MAX_STACK_SIZE, nextQty);
    }
    this.emitSnapshot();
  }

  /**
   * Raycasts against all placed furniture & consoles (beds, tables, chairs, sofas, chests,
   * gaming consoles, control consoles, vault consoles, silo consoles) so ANY can be removed manually!
   */
  private raycastFurniture(
    eye: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist = 7.5
  ): { record: PlacedFurnitureRecord; dist: number } | null {
    this.raycaster.set(eye, dir);
    this.raycaster.near = 0.1;
    this.raycaster.far = maxDist;

    let bestRec: PlacedFurnitureRecord | null = null;
    let bestDist = maxDist + 1;

    for (const rec of this.furnitureRecords) {
      const center = new THREE.Vector3(rec.x, rec.y + 0.65, rec.z);
      const roughDist = center.distanceTo(eye);
      if (roughDist > maxDist + 1.5) continue;

      const group = this.furnitureMeshes.get(rec.id);
      if (group) {
        group.updateMatrixWorld(true);
        const hits = this.raycaster.intersectObject(group, true);
        if (hits.length > 0 && hits[0].distance < bestDist) {
          bestDist = hits[0].distance;
          bestRec = rec;
          continue;
        }
      }

      // Fallback cone check for very thin parts/handles
      const toF = center.sub(eye);
      const d = toF.length();
      if (d < Math.min(4.8, bestDist) && toF.normalize().dot(dir) > 0.94) {
        bestDist = d;
        bestRec = rec;
      }
    }

    return bestRec ? { record: bestRec, dist: bestDist } : null;
  }

  public removeFurnitureRecord(rec: PlacedFurnitureRecord) {
    const mesh = this.furnitureMeshes.get(rec.id);
    if (mesh) {
      this.scene.remove(mesh);
      disposeObject3D(mesh);
      this.furnitureMeshes.delete(rec.id);
    }
    this.furnitureRecords = this.furnitureRecords.filter((f) => f.id !== rec.id);

    // If bed was removed, wake any NPC assigned to it
    if (isBedFurniture(rec.type)) {
      for (const n of this.npcs) {
        if (n.bedId === rec.id) {
          n.bedId = undefined;
          n.sleeping = false;
          n.sleepBadge.visible = false;
        }
      }
    }

    // If chest was removed, cleanly return all stored contents to the player & clear storage!
    let returnedCount = 0;
    if (rec.type === 'cofre') {
      const key = this.getChestKey(rec.x, rec.y, rec.z);
      const stored = this.chestStorage.get(key);
      if (stored && stored.length > 0) {
        for (const entry of stored) {
          this.giveItem(entry.item, entry.count);
          returnedCount += entry.count;
        }
      }
      this.chestStorage.delete(key);
      this.persistChests();
    }

    if (this.settings.mode === 'supervivencia') {
      const meta = FURNITURE_CATALOG[rec.type];
      this.giveItem({ kind: 'furniture', id: rec.type, name: meta.name, icon: meta.icon }, 1);
    }

    sfx.playBreak();
    const meta = FURNITURE_CATALOG[rec.type];
    if (returnedCount > 0) {
      this.callbacks.onToast(`🧰 ${meta.name} retirado (+${returnedCount} objeto(s) devueltos)`);
    } else {
      this.callbacks.onToast(`🔨 ${meta.name} retirado`);
    }
    this.saveProgress();
    this.emitSnapshot();
  }

  public performBreak() {
    if (this.paused || this.activeVehicle) return;
    sfx.unlock();
    const eye = this.playerPos.clone().add(new THREE.Vector3(0, 1.55, 0));
    const dir = this.getLookDirection();
    const hit = this.world.raycast(eye, dir, 8.5, false);
    const blockDist = hit ? hit.blockPos.clone().addScalar(0.5).distanceTo(eye) : Infinity;

    // 1. Check ALL furniture & consoles (beds, tables, chairs, sofas, chests, game/control/vault/silo consoles)
    const furnHit = this.raycastFurniture(eye, dir, 7.5);
    if (furnHit && furnHit.dist <= blockDist + 0.35) {
      this.removeFurnitureRecord(furnHit.record);
      return;
    }

    if (!hit) return;

    const b = hit.blockId;

    // IMPORTANT: Breaking a Nuclear Bomb picks it up / disarms it — NEVER detonates without Detonator!
    if (b === BlockId.NukeBomb) {
      this.nukes.removeLinkedBombIfPresent(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z);
      this.world.setBlock(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z, BlockId.Air);
      sfx.playBreak();
      this.callbacks.onToast('☢️ Bomba Nuclear retirada');
      return;
    }

    if (b === BlockId.TNT) {
      this.nukes.armClassicTNT(hit.blockPos);
      return;
    }

    if (this.isDoorBlock(b)) {
      const isTop = b === BlockId.DoorClosedTop || b === BlockId.DoorOpenTop;
      const baseY = isTop ? hit.blockPos.y - 1 : hit.blockPos.y;
      this.world.setBlock(hit.blockPos.x, baseY, hit.blockPos.z, BlockId.Air, true, false);
      this.world.setBlock(hit.blockPos.x, baseY + 1, hit.blockPos.z, BlockId.Air, true, true);
      sfx.playBreak();
      if (this.settings.mode === 'supervivencia') {
        this.giveItem(
          { kind: 'block', id: String(BlockId.DoorClosed), name: BLOCK_CATALOG[BlockId.DoorClosed].name, icon: '🚪', blockId: BlockId.DoorClosed },
          1
        );
      }
      return;
    }

    this.world.setBlock(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z, BlockId.Air);
    sfx.playBreak();

    // Deduct pickaxe / axe durability in Survival
    const held = this.hotbar[this.activeSlot];
    if (held?.kind === 'tool' && (held.id === 'pico_hierro' || held.id === 'hacha_hierro')) {
      this.consumeToolDurability(held.id as ToolId);
    }

    // Trigger realistic structural support check when breaking building walls/bases!
    this.structuralPhysics.checkSupportAround(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z, 3);

    // Grant drops! (Apple leaves drop Apples; ripe crops drop food!)
    if (b === BlockId.AppleLeaves) {
      this.giveItem({ kind: 'tool', id: 'manzana', name: 'Manzana Roja', icon: '🍎' }, 1);
      this.callbacks.onToast('🍎 ¡Obtuviste Manzana Roja!');
    } else if (b === BlockId.CropWheat3) {
      this.giveItem({ kind: 'tool', id: 'trigo_item', name: 'Trigo Cosechado', icon: '🌾' }, 2);
    } else if (b === BlockId.CropBeet3) {
      this.giveItem({ kind: 'tool', id: 'remolacha_item', name: 'Remolacha', icon: '🟣' }, 2);
    } else if (b === BlockId.CropCarrot3) {
      this.giveItem({ kind: 'tool', id: 'zanahoria_item', name: 'Zanahoria', icon: '🥕' }, 2);
    } else if (b === BlockId.CropMelon3) {
      this.giveItem({ kind: 'tool', id: 'sandia_item', name: 'Rodaja de Sandía', icon: '🍉' }, 3);
    } else if (b === BlockId.CropPumpkin3) {
      this.giveItem({ kind: 'tool', id: 'calabaza_item', name: 'Calabaza Asada', icon: '🎃' }, 2);
    } else if (this.settings.mode === 'supervivencia' && !BLOCK_CATALOG[b]?.isLeaf) {
      const normalized = b === BlockId.PineWood || b === BlockId.PalmWood ? BlockId.Wood : b;
      this.giveItem(
        { kind: 'block', id: String(normalized), name: BLOCK_CATALOG[normalized].name, icon: '🧱', blockId: normalized },
        1
      );
    }
  }

  private spawnVehicle(vId: VehicleId, placePos: THREE.Vector3 | null) {
    const meta = VEHICLE_CATALOG[vId];
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    let p = placePos
      ? placePos.clone().add(new THREE.Vector3(0.5, 0.1, 0.5))
      : this.playerPos.clone().addScaledVector(forward, 5);

    if (meta.domain === 'water') {
      const check = this.playerPos.clone().addScaledVector(forward, 5);
      const inW =
        this.world.getBlock(check.x, WATER_LEVEL, check.z) === BlockId.Water ||
        this.world.getBlock(this.playerPos.x, WATER_LEVEL, this.playerPos.z) === BlockId.Water;
      if (!inW) {
        this.callbacks.onToast('🚢 Acércate al océano para botar el Barco de Carga');
        return;
      }
      p = new THREE.Vector3(check.x, WATER_LEVEL + 0.25, check.z);
    } else {
      p.y = this.world.getSurfaceY(p.x, p.z) + 0.1;
    }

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
      nukeAmmo: meta.maxNukeAmmo || 0,
      cargo: [],
      passengerIds: [],
    };
    this.vehicles.push(v);
    this.activeVehicle = v;
    sfx.playBuild();
    this.callbacks.onToast(`${meta.icon} ¡Pilotando ${meta.name}!`);
    this.emitSnapshot();
  }

  public toggleVehicleMount() {
    if (this.activeCustomVehicle) {
      const cv = this.activeCustomVehicle;
      this.activeCustomVehicle = null;
      this.playerPos.set(cv.position.x + 2.5, this.world.getSurfaceY(cv.position.x + 2.5, cv.position.z) + 0.2, cv.position.z);
      this.playerVel.set(0, 0, 0);
      this.emitSnapshot();
      return;
    }
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      this.activeVehicle = null;
      this.playerPos.set(v.position.x + 2.5, this.world.getSurfaceY(v.position.x + 2.5, v.position.z) + 0.2, v.position.z);
      this.playerVel.set(0, 0, 0);
      this.emitSnapshot();
      return;
    }
    const nearCustom = this.findNearestCustomVehicle(7.5);
    if (nearCustom) {
      this.activeCustomVehicle = nearCustom;
      this.emitSnapshot();
      return;
    }
    const near = this.findNearestVehicle(7.5);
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

  private spawnNpcInternal(
    type: NpcId,
    pos: THREE.Vector3,
    id?: string,
    overrideShotgun?: ShotgunId,
    initialYaw = 0
  ) {
    // Unlimited units (NO MAX_NPCS / MAX_UNITS cap!) — mobile FPS maintained via distance LOD!
    const built = createUprightHumanNpc(type, overrideShotgun);
    built.mesh.position.set(pos.x, pos.y, pos.z);
    built.mesh.rotation.set(0, initialYaw, 0); // STRICTLY UPRIGHT (+Y)!
    this.scene.add(built.mesh);
    this.npcs.push({
      ...built,
      id: id || `npc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      position: pos.clone(),
      targetPos: pos.clone(),
      yaw: initialYaw,
      walkPhase: Math.random() * 6,
      recoilTimer: 0,
      waitTimer: 1.8 + Math.random() * 2,
      hp: built.meta.maxHp,
      maxHp: built.meta.maxHp,
      sleeping: false,
      bedId: undefined,
      aiTickAccum: Math.random() * 0.25,
      attackCooldown: 0.5,
      steerAngle: 0,
      steerTimer: 0,
      stuckCount: 0,
    });
  }

  private spawnAnimalInternal(type: AnimalId, pos: THREE.Vector3, id?: string) {
    // Unlimited animals too
    const meta = ANIMAL_CATALOG[type];
    const { group, legs } = createAnimalMesh(type);
    group.position.set(pos.x, pos.y, pos.z);
    group.rotation.set(0, 0, 0);
    this.scene.add(group);
    this.animals.push({
      id: id || `ani_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type,
      meta,
      mesh: group,
      legs,
      position: pos.clone(),
      targetPos: pos.clone(),
      yaw: 0,
      walkPhase: 0,
      waitTimer: 1 + Math.random() * 3,
      hp: meta.hp,
    });
  }

  /**
   * Exact 3-min Day (0.00..0.50 = 180s) & 3-min Night (0.50..1.00 = 180s)
   */
  public isNight(): boolean {
    return this.timeOfDay >= 0.5;
  }

  private updateAtmosphere(dt: number) {
    const dayFactor = this.sky.update(
      dt,
      this.timeOfDay,
      this.playerPos,
      this.raining,
      (x, z) => this.world.getHighestSolidY(x, z)
    );
    this.scene.background = this.sky.currentSkyColor;

    const fogFar = Math.max(52, this.settings.renderDistance * 16);
    if (!this.scene.fog) {
      this.scene.fog = new THREE.Fog(this.sky.currentSkyColor.getHex(), fogFar * 0.48, fogFar);
    } else {
      const f = this.scene.fog as THREE.Fog;
      f.color.copy(this.sky.currentSkyColor);
      f.near = fogFar * 0.48;
      f.far = fogFar;
    }

    const light = 0.4 + dayFactor * 0.6;
    // If player has active Radiation status effect, tint terrain slightly yellowish!
    if (this.activeEffects.has('radiacion')) {
      this.atlas.opaqueMaterial.color.setRGB(Math.min(1, light * 1.08), Math.min(1, light * 1.05), light * 0.72);
    } else {
      this.atlas.opaqueMaterial.color.setRGB(light, light, Math.min(1, light + 0.04));
    }
    this.atlas.transparentMaterial.color.setRGB(light, light, Math.min(1, light + 0.05));
    this.atlas.emissiveMaterial.color.setRGB(1, 1, 1);
  }

  private startLoop() {
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      const rawDt = this.clock.getDelta();
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      if (!this.paused) {
        // Exact 360s full cycle: 180s day + 180s night!
        const prevT = this.timeOfDay;
        this.timeOfDay = (this.timeOfDay + dt / 360) % 1;
        if (this.timeOfDay < prevT) this.daysPlayed++;

        // Dynamic random rain
        if (this.settings.rainMode === 'auto') {
          this.rainWeatherTimer -= dt;
          if (this.rainWeatherTimer <= 0) {
            this.raining = Math.random() < 0.32;
            this.rainWeatherTimer = this.raining ? 40 + Math.random() * 45 : 70 + Math.random() * 80;
          }
        }

        this.playerShotCooldown = Math.max(0, this.playerShotCooldown - dt);
        this.updateAtmosphere(dt);
        this.world.updateAround(this.playerPos.x, this.playerPos.z, this.settings.renderDistance, 2);
        this.world.updateLiquidFlow(dt, 16);
        this.world.updateNuclearWaves(dt, 2);

        this.cropTickTimer += dt;
        if (this.cropTickTimer >= 2.0) {
          this.world.updateCropGrowth(this.cropTickTimer);
          this.cropTickTimer = 0;
        }

        this.updatePlayerOrVehicle(dt);
        this.updateMining(dt);
        this.updateStatusEffectsAndEnv(dt);
        this.updateNpcs(dt);
        this.updateAnimals(dt);
        this.updateTracers(dt);
        this.nukes.update(dt);
        if (this.structuralPhysics.isActive()) this.structuralPhysics.update(dt);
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

  /**
   * Hold-to-Break Mining System (2.3.0):
   * - Creative mode: ~0.2s quick hold breaks block/furniture
   * - Survival mode: realistic block hardness (dirt ~0.4s, wood ~1.2s, stone/concrete ~2.2s, ores ~3.5s)
   * - Displays pulsing dark crack overlay on targeted block & circular HUD progress ring!
   */
  private updateMining(dt: number) {
    if (!this.miningHeld || this.paused || this.activeVehicle) {
      this.miningProgress = 0;
      this.miningTargetKey = '';
      this.crackOverlayMesh.visible = false;
      return;
    }

    const eye = this.playerPos.clone().add(new THREE.Vector3(0, 1.55, 0));
    const dir = this.getLookDirection();
    const hit = this.world.raycast(eye, dir, 8.5, false);
    const blockDist = hit ? hit.blockPos.clone().addScalar(0.5).distanceTo(eye) : Infinity;
    const furnHit = this.raycastFurniture(eye, dir, 7.5);

    const isFurn = !!furnHit && furnHit.dist <= blockDist + 0.35;
    if (!isFurn && !hit) {
      this.miningProgress = 0;
      this.miningTargetKey = '';
      this.crackOverlayMesh.visible = false;
      return;
    }

    const targetKey = isFurn
      ? `f:${furnHit!.record.id}`
      : `b:${hit!.blockPos.x},${hit!.blockPos.y},${hit!.blockPos.z}`;

    if (targetKey !== this.miningTargetKey) {
      this.miningTargetKey = targetKey;
      this.miningProgress = 0;
    }

    const held = this.hotbar[this.activeSlot];
    const toolId = held?.kind === 'tool' ? held.id : undefined;
    const duration =
      this.settings.mode === 'creativo'
        ? 0.2
        : isFurn
        ? 0.5
        : getBlockBreakTime(hit!.blockId, toolId);

    this.miningProgress = Math.min(1, this.miningProgress + dt / Math.max(0.12, duration));

    if (!isFurn && hit) {
      this.crackOverlayMesh.visible = true;
      this.crackOverlayMesh.position.set(hit.blockPos.x + 0.5, hit.blockPos.y + 0.5, hit.blockPos.z + 0.5);
      (this.crackOverlayMesh.material as THREE.MeshBasicMaterial).opacity = this.miningProgress * 0.55;
    } else {
      this.crackOverlayMesh.visible = false;
    }

    if (this.miningProgress >= 1) {
      this.performBreak();
      this.miningProgress = 0;
      this.miningTargetKey = '';
      this.crackOverlayMesh.visible = false;
    }
  }

  private updateTracers(dt: number) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      this.tracers[i].age += dt;
      if (this.tracers[i].age >= 0.12) {
        this.scene.remove(this.tracers[i].line);
        this.tracers[i].line.geometry.dispose();
        this.tracers.splice(i, 1);
      }
    }
  }

  private updateStatusEffectsAndEnv(dt: number) {
    for (const [id, eff] of this.activeEffects.entries()) {
      eff.remaining -= dt;
      if (eff.remaining <= 0) {
        this.activeEffects.delete(id);
        continue;
      }
      if (this.settings.mode === 'supervivencia') {
        const mult =
          this.settings.difficulty === 'dificil'
            ? 1.4
            : this.settings.difficulty === 'facil'
            ? 0.6
            : this.settings.difficulty === 'pacifico'
            ? 0
            : 1;
        if (id === 'radiacion') this.health -= 4.0 * mult * dt;
        if (id === 'veneno') this.health -= 4.5 * mult * dt;
        if (id === 'quemaduras') this.health -= 6.5 * mult * dt;
        if (id === 'hambre' && this.hunger <= 5) this.health -= 2.2 * mult * dt;
      }
    }

    if (this.settings.mode === 'supervivencia') {
      const moving = Math.abs(this.input.moveX) > 0.08 || Math.abs(this.input.moveZ) > 0.08;
      if (moving) this.hunger = Math.max(0, this.hunger - (this.input.sprint ? 1.4 : 0.4) * dt);
      if (this.hunger < 25) this.applyStatusEffect('hambre', 3);
      if (this.health <= 0) {
        this.health = 100;
        this.hunger = 100;
        this.activeEffects.clear();
        const sy = this.world.getSurfaceY(0, 0);
        this.playerPos.set(0.5, sy, 0.5);
        this.callbacks.onToast('❤️ Reapareciste en el punto de inicio');
      }
    }

    this.envCheckTimer += dt;
    if (this.envCheckTimer < 0.35) return;
    this.envCheckTimer = 0;

    if (this.inLiquid === BlockId.Water) this.activeEffects.delete('quemaduras');
    else if (this.inLiquid === BlockId.Lava) this.applyStatusEffect('quemaduras', 6);
    else if (this.inLiquid === BlockId.PoisonLiquid) this.applyStatusEffect('veneno', 6);
    else if (this.inLiquid === BlockId.RadioactiveLiquid) this.applyStatusEffect('radiacion', 7);
    else if (this.inLiquid === BlockId.MilkLiquid) this.activeEffects.clear();

    const underfoot = this.world.getBlock(this.playerPos.x, this.playerPos.y - 0.2, this.playerPos.z);
    if (underfoot === BlockId.Ice || this.world.getBiomeAt(this.playerPos.x, this.playerPos.z) === 'tundra') {
      this.applyStatusEffect('hielo', 4);
    }

    if (!this.isInsideSealedShelter(this.playerPos)) {
      let radiated = false;
      for (const z of this.nukes.radiationZones) {
        if (this.playerPos.distanceTo(z.center) <= z.radius) { radiated = true; break; }
      }
      if (!radiated) {
        const px = Math.floor(this.playerPos.x);
        const py = Math.floor(this.playerPos.y);
        const pz = Math.floor(this.playerPos.z);
        for (let dx = -2; dx <= 2 && !radiated; dx++) {
          for (let dy = -1; dy <= 2 && !radiated; dy++) {
            for (let dz = -2; dz <= 2 && !radiated; dz++) {
              const b = this.world.getBlock(px + dx, py + dy, pz + dz);
              if (BLOCK_CATALOG[b]?.radioactive) radiated = true;
            }
          }
        }
      }
      if (radiated) {
        if (this.hasAntiRadiationArmor()) this.activeEffects.delete('radiacion');
        else {
          this.applyStatusEffect('radiacion', 5);
          sfx.playGeigerClick();
        }
      }
    } else {
      this.activeEffects.delete('radiacion');
    }
  }

  /**
   * Snappy, agile movement: instant acceleration & crisp dry braking on ground (zero slippery lag!)
   */
  private updatePlayerOrVehicle(dt: number) {
    if (this.activeCustomVehicle) {
      this.updateCustomVehicleControl(this.activeCustomVehicle, dt);
      return;
    }
    if (this.activeVehicle) {
      this.updateVehicleControl(this.activeVehicle, dt);
      return;
    }

    const oilSlow = this.inLiquid === BlockId.Oil ? 0.48 : 1;
    const iceSlow = this.activeEffects.has('hielo') ? 0.76 : 1;
    const baseSpeed = (this.input.sprint ? 12.2 : 7.6) * oilSlow * iceSlow;
    const speed = this.flying ? baseSpeed * 1.45 : this.inLiquid ? Math.min(5.6, baseSpeed) : baseSpeed;

    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const move = new THREE.Vector3()
      .addScaledVector(forward, -this.input.moveZ)
      .addScaledVector(right, this.input.moveX);
    if (move.lengthSq() > 1) move.normalize();

    // Apply & decay shockwave knockback if present
    const totalDx = (move.x * speed + this.knockbackVel.x) * dt;
    const totalDz = (move.z * speed + this.knockbackVel.z) * dt;
    this.knockbackVel.multiplyScalar(Math.max(0, 1 - dt * 8));

    const prevX = this.playerPos.x;
    const prevZ = this.playerPos.z;

    this.inLiquid =
      this.world.isLiquid(this.playerPos.x, this.playerPos.y + 0.25, this.playerPos.z) ||
      this.world.isLiquid(this.playerPos.x, this.playerPos.y + 1.05, this.playerPos.z);

    if (this.inLiquid && !this.wasInLiquid) sfx.playSplash();
    this.wasInLiquid = !!this.inLiquid;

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

    tryAxis('x', totalDx);
    tryAxis('z', totalDz);

    const horizSpeed = dt > 0 ? Math.hypot(this.playerPos.x - prevX, this.playerPos.z - prevZ) / dt : 0;
    const GROUND_EPS = 0.04;
    const floorTop = this.getFloorTopAt(this.playerPos.x, this.playerPos.y, this.playerPos.z, GROUND_EPS);

    if (this.flying) {
      this.isGrounded = false;
      const vy = (this.input.up ? 12.5 : 0) - (this.input.down ? 12.5 : 0);
      const nextY = Math.max(1.5, Math.min(MAX_PLAYER_Y, this.playerPos.y + vy * dt));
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
      if (this.input.up) this.playerVel.y = 5.8;
      else if (this.input.down) this.playerVel.y = -4.2;
      else this.playerVel.y = this.playerPos.y < WATER_LEVEL - 0.15 ? 1.9 : -1.1;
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
        this.playerVel.y = 8.2;
        this.isGrounded = false;
      }
    } else {
      this.isGrounded = false;
      this.playerVel.y = Math.max(-26, this.playerVel.y - 22 * dt);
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

    if (this.isGrounded && !this.flying && horizSpeed > 0.08) {
      this.bobPhase += dt * (this.input.sprint ? 13 : 9.5);
      const targetBob = Math.sin(this.bobPhase) * 0.036;
      this.bobOffset += (targetBob - this.bobOffset) * Math.min(1, dt * 16);
    } else {
      this.bobOffset += (0 - this.bobOffset) * Math.min(1, dt * 18);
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

  public isAnyVaultDoorBlocking(
    x: number,
    y: number,
    z: number,
    radius = 0.28,
    entityHeight = 1.7
  ): boolean {
    for (const vd of this.vaultDoors) {
      if (isBlockedByVaultDoor(vd, x, y, z, radius, entityHeight)) return true;
    }
    return false;
  }

  private collidesBodyAt(x: number, y: number, z: number): boolean {
    if (this.isAnyVaultDoorBlocking(x, y, z, 0.3, 1.7)) return true;
    const r = 0.28;
    for (const dx of [-r, r])
      for (const dz of [-r, r])
        if (this.world.isSolid(x + dx, y + 0.15, z + dz) || this.world.isSolid(x + dx, y + 1.45, z + dz))
          return true;
    return false;
  }

  private collidesHeadAt(x: number, y: number, z: number): boolean {
    if (this.isAnyVaultDoorBlocking(x, y - 1.65, z, 0.3, 1.7)) return true;
    const r = 0.28;
    for (const dx of [-r, r])
      for (const dz of [-r, r])
        if (this.world.isSolid(x + dx, y, z + dz)) return true;
    return false;
  }

  private updateCustomVehicleControl(cv: LiveCustomVehicle, dt: number) {
    cv.yaw -= this.input.moveX * 2.2 * dt;
    this.yaw = cv.yaw;

    const throttle = -this.input.moveZ;
    const boost = this.input.nitro || this.input.sprint ? 1.35 : 1.0;
    const targetSpeed = throttle * cv.maxSpeed * boost;
    cv.speed += (targetSpeed - cv.speed) * Math.min(1, dt * (Math.abs(throttle) < 0.05 ? 8 : 5.5));

    const forward = new THREE.Vector3(-Math.sin(cv.yaw), 0, -Math.cos(cv.yaw));
    const nx = cv.position.x + forward.x * cv.speed * dt;
    const nz = cv.position.z + forward.z * cv.speed * dt;

    const sy = this.world.getSurfaceY(nx, nz);
    const liq = this.world.isLiquid(nx, sy - 1, nz);
    const doorBlocked = this.isAnyVaultDoorBlocking(nx, cv.position.y, nz, 1.1, 1.8);
    if (!liq && !doorBlocked && Math.abs(sy - cv.position.y) <= 2.2) {
      cv.position.x = nx;
      cv.position.z = nz;
      cv.position.y += (sy - cv.position.y) * Math.min(1, dt * 12);
    } else {
      cv.speed *= 0.25;
    }

    // Spin every wheel block smoothly based on forward speed!
    cv.wheelSpin -= cv.speed * dt * 2.1;
    for (const wm of cv.wheelMeshes) {
      wm.rotation.x = cv.wheelSpin;
    }

    cv.mesh.position.copy(cv.position);
    cv.mesh.rotation.y = cv.yaw;
    this.playerPos.copy(cv.position);

    if (Math.abs(cv.speed) > 1.8) {
      this.engineSoundTimer += dt;
      if (this.engineSoundTimer >= 0.22) {
        this.engineSoundTimer = 0;
        sfx.playEnginePulse(Math.min(1, Math.abs(cv.speed) / cv.maxSpeed), false);
      }
    }
  }

  private updateVehicleControl(v: LiveVehicle, dt: number) {
    v.yaw -= this.input.moveX * 2.3 * dt;
    this.yaw = v.yaw;

    const needsFuel = this.settings.mode === 'supervivencia';
    const hasFuel = !needsFuel || v.fuel > 0;
    const throttle = hasFuel ? -this.input.moveZ : 0;
    const nitroOn = (this.input.nitro || this.input.sprint) && v.meta.hasNitro && hasFuel && Math.abs(throttle) > 0.1;

    if (nitroOn && !v.nitroActive) sfx.playNitro();
    v.nitroActive = nitroOn;
    if (needsFuel && Math.abs(throttle) > 0.1) v.fuel = Math.max(0, v.fuel - (nitroOn ? 4.0 : 1.4) * dt);

    const maxSpd = v.meta.speed * (nitroOn ? v.meta.nitroMultiplier : 1);
    // Crisp responsive acceleration & braking
    v.speed += (throttle * maxSpd - v.speed) * Math.min(1, dt * (Math.abs(throttle) < 0.05 ? 9 : 6));

    const forward = new THREE.Vector3(-Math.sin(v.yaw), 0, -Math.cos(v.yaw));
    const nx = v.position.x + forward.x * v.speed * dt;
    const nz = v.position.z + forward.z * v.speed * dt;

    if (v.meta.domain === 'water') {
      if (this.world.getBlock(nx, WATER_LEVEL, nz) === BlockId.Water) {
        v.position.x = nx;
        v.position.z = nz;
      }
      v.position.y = WATER_LEVEL + 0.28 + Math.sin(performance.now() * 0.003) * 0.06;
    } else if (v.meta.domain === 'land') {
      const sy = this.world.getSurfaceY(nx, nz);
      const liq = this.world.isLiquid(nx, sy - 1, nz);
      const doorBlocked = this.isAnyVaultDoorBlocking(nx, v.position.y, nz, 1.1, 1.8);
      if (!liq && !doorBlocked && Math.abs(sy - v.position.y) <= 2.2) {
        v.position.x = nx;
        v.position.z = nz;
        v.position.y += (sy - v.position.y) * Math.min(1, dt * 12);
      } else {
        v.speed *= 0.3;
      }
    } else {
      v.position.x = nx;
      v.position.z = nz;
      const climb = (this.input.up ? 1 : 0) - (this.input.down ? 1 : 0);
      const minY = this.world.getSurfaceY(nx, nz) + 0.5;
      v.position.y = Math.max(minY, Math.min(MAX_PLAYER_Y, v.position.y + climb * 14.5 * dt));
    }

    v.mesh.position.copy(v.position);
    v.mesh.rotation.y = v.yaw;
    this.playerPos.copy(v.position);

    if (Math.abs(v.speed) > 2.0) {
      this.engineSoundTimer += dt;
      if (this.engineSoundTimer >= 0.2) {
        this.engineSoundTimer = 0;
        sfx.playEnginePulse(Math.min(1, Math.abs(v.speed) / v.meta.speed), v.meta.domain === 'air');
      }
    }
  }

  /**
   * Smart Human AI (2.1.0):
   * - ALWAYS 100% upright (+Y: rotation.x = 0, rotation.z = 0)
   * - Max jump height = strictly 1 block! Must use 2-block-tall doors to enter/exit walled structures
   * - At night: strict 1-to-1 bed occupancy! Surplus units stay awake when all beds are taken
   * - Unlimited units with smart distance LOD throttling (distant units tick at lower frequency, never deleted)
   */
  private updateNpcs(dt: number) {
    const night = this.isNight();
    const px = this.playerPos.x;
    const pz = this.playerPos.z;

    // Collect currently claimed beds for strict 1-to-1 night occupancy
    const occupiedBeds = new Set<string>();
    const validBedIds = new Set<string>();
    for (const f of this.furnitureRecords) {
      if (isBedFurniture(f.type)) validBedIds.add(f.id);
    }

    if (night) {
      for (const n of this.npcs) {
        if (n.hp > 0 && n.bedId && validBedIds.has(n.bedId) && !occupiedBeds.has(n.bedId)) {
          occupiedBeds.add(n.bedId);
        } else if (n.bedId && (!validBedIds.has(n.bedId) || occupiedBeds.has(n.bedId))) {
          n.bedId = undefined;
          n.sleeping = false;
        }
      }
    }

    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const n = this.npcs[i];
      if (n.hp <= 0) {
        if (n.bedId) occupiedBeds.delete(n.bedId);
        this.scene.remove(n.mesh);
        disposeObject3D(n.mesh);
        this.npcs.splice(i, 1);
        continue;
      }

      // Mounted Passengers travel cleanly seated inside Bus, Car, Passenger Plane or Cargo Truck!
      if (n.mountedVehicleId) {
        const veh = this.vehicles.find((v) => v.id === n.mountedVehicleId);
        if (veh && n.seatIndex !== undefined && veh.meta.seatOffsets[n.seatIndex]) {
          const [sx, sy, sz] = veh.meta.seatOffsets[n.seatIndex];
          const cos = Math.cos(veh.yaw);
          const sin = Math.sin(veh.yaw);
          const wx = veh.position.x + sx * cos + sz * sin;
          const wz = veh.position.z - sx * sin + sz * cos;
          const wy = veh.position.y + sy;
          n.position.set(wx, wy, wz);
          n.mesh.position.set(wx, wy, wz);
          n.yaw = veh.yaw + Math.PI;
          n.mesh.rotation.set(0, n.yaw, 0);
          this.resetLimbPose(n);
          continue;
        } else {
          n.mountedVehicleId = undefined;
          n.seatIndex = undefined;
        }
      }

      // Smart Distance LOD for unlimited units on Android:
      // Near (<=42m): full 60Hz; Mid (42..85m): ~4Hz; Far (>85m): ~1.5Hz
      const distSq = (n.position.x - px) ** 2 + (n.position.z - pz) ** 2;
      let stepDt = dt;
      if (distSq > 85 * 85) {
        n.aiTickAccum += dt;
        if (n.aiTickAccum < 0.65) continue;
        stepDt = Math.min(0.25, n.aiTickAccum);
        n.aiTickAccum = 0;
        n.hpBarBg.visible = false;
        n.hpBarFill.visible = false;
      } else if (distSq > 42 * 42) {
        n.aiTickAccum += dt;
        if (n.aiTickAccum < 0.25) continue;
        stepDt = Math.min(0.18, n.aiTickAccum);
        n.aiTickAccum = 0;
      } else {
        n.aiTickAccum = 0;
      }

      n.attackCooldown = Math.max(0, n.attackCooldown - stepDt);
      n.recoilTimer = Math.max(0, n.recoilTimer - stepDt);

      // Keep HP bar facing camera horizontally
      if (n.hpBarBg.visible) {
        n.hpBarBg.lookAt(this.camera.position);
        n.hpBarFill.lookAt(this.camera.position);
      }

      // 0. Krassman 3.0.0 Smart Danger Awareness: flee nearby collapsing buildings immediately!
      const collapses = this.structuralPhysics.getActiveCollapseCenters();
      if (collapses.length > 0) {
        let nearestCollapse: THREE.Vector3 | null = null;
        let minCD = 22;
        for (const cc of collapses) {
          const d = Math.hypot(cc.x - n.position.x, cc.z - n.position.z);
          if (d < minCD) { minCD = d; nearestCollapse = cc; }
        }
        if (nearestCollapse) {
          const away = n.position.clone().sub(nearestCollapse).setY(0);
          if (away.lengthSq() < 0.01) away.set(1, 0, 0);
          away.normalize().multiplyScalar(14);
          this.walkUprightNpcToward(n, n.position.clone().add(away), 3.3, stepDt);
          continue;
        }
      }

      // 1. Nighttime Strict 1-to-1 Bed Seeking & Sleeping (ALL units: villagers, military, AND enemies!)
      if (night && n.meta.faction !== 'mutante') {
        let myBed: PlacedFurnitureRecord | null = null;
        if (n.bedId) {
          myBed = this.furnitureRecords.find((f) => f.id === n.bedId && isBedFurniture(f.type)) || null;
        }
        if (!myBed) {
          const freeBed = this.findNearestAvailableBed(n.position, 28, occupiedBeds);
          if (freeBed) {
            n.bedId = freeBed.id;
            occupiedBeds.add(freeBed.id);
            myBed = freeBed;
          }
        }

        if (myBed) {
          const dBed = Math.hypot(myBed.x - n.position.x, myBed.z - n.position.z);
          if (dBed < 1.35 && Math.abs(myBed.y - n.position.y) <= 1.5) {
            n.sleeping = true;
            n.sleepBadge.visible = true;
            this.resetLimbPose(n);
            n.mesh.rotation.set(0, n.yaw, 0);
            continue;
          } else {
            n.sleeping = false;
            n.sleepBadge.visible = false;
            this.walkUprightNpcToward(n, new THREE.Vector3(myBed.x, myBed.y, myBed.z), 2.35, stepDt);
            continue;
          }
        } else {
          // No free bed left in the village -> stay awake! (NEVER stack 2 units on 1 bed)
          n.sleeping = false;
          n.sleepBadge.visible = false;
        }
      } else {
        n.sleeping = false;
        n.bedId = undefined;
        n.sleepBadge.visible = false;
      }

      // 2. Faction Combat with Shotguns!
      // Military actively defend villagers against Gunners (Artilleros), Raiders (Saqueadores) & Mutants!
      if (n.meta.faction === 'militar') {
        let bestTarget: LiveNpc | null = null;
        let bestScore = Infinity;
        for (const o of this.npcs) {
          if ((o.meta.faction !== 'enemigo' && o.meta.faction !== 'mutante') || o.hp <= 0) continue;
          const distSelf = o.position.distanceTo(n.position);
          if (distSelf > 28) continue;
          // Prioritize hostiles threatening nearby villagers!
          let threateningVillager = false;
          for (const v of this.npcs) {
            if (v.meta.faction === 'aldeano' && v.hp > 0 && v.position.distanceTo(o.position) < 16) {
              threateningVillager = true;
              break;
            }
          }
          const score = threateningVillager ? distSelf * 0.55 : distSelf;
          if (score < bestScore) {
            bestScore = score;
            bestTarget = o;
          }
        }
        if (bestTarget) {
          this.engageWithShotgun(n, bestTarget.position, () => {
            bestTarget!.hp -= n.shotgun ? SHOTGUN_CATALOG[n.shotgun].damage * 0.65 : 22;
            this.updateNpcHpBar(bestTarget!);
          }, stepDt);
          continue;
        }
      }

      if ((n.meta.faction === 'enemigo' || n.meta.faction === 'mutante') && this.settings.difficulty !== 'pacifico') {
        const allyTarget = this.npcs.find(
          (o) => (o.meta.faction === 'militar' || o.meta.faction === 'aldeano') && o.hp > 0 && o.position.distanceTo(n.position) < 18
        );
        const distPlayer = n.position.distanceTo(this.playerPos);

        if (allyTarget && allyTarget.position.distanceTo(n.position) <= distPlayer) {
          this.engageWithShotgun(n, allyTarget.position, () => {
            allyTarget.hp -= 18;
            this.updateNpcHpBar(allyTarget);
          }, stepDt);
          continue;
        } else if (distPlayer < 17 && !this.isInsideSealedShelter(this.playerPos)) {
          this.engageWithShotgun(n, this.playerPos, () => {
            if (this.settings.mode === 'supervivencia') {
              this.health -= n.meta.faction === 'mutante' ? 10 : 12;
              if (n.meta.faction === 'mutante') this.applyStatusEffect('radiacion', 4);
            }
          }, stepDt);
          continue;
        }
      }

      // 2b. Villagers flee from nearby hostile Gunners/Raiders/Mutants toward cover or nearby Military!
      if (n.meta.faction === 'aldeano') {
        const nearbyThreat = this.npcs.find(
          (o) =>
            (o.meta.faction === 'enemigo' || o.meta.faction === 'mutante') &&
            o.hp > 0 &&
            o.position.distanceTo(n.position) < 13
        );
        if (nearbyThreat) {
          const away = n.position.clone().sub(nearbyThreat.position).setY(0);
          if (away.lengthSq() < 0.01) away.set(1, 0, 0);
          away.normalize().multiplyScalar(8);
          const fleeGoal = n.position.clone().add(away);
          this.walkUprightNpcToward(n, fleeGoal, 2.75, stepDt);
          continue;
        }
      }

      // 2c. Smart Shelter Seeking during Rain, Night (when awake), or nearby Radiation!
      // Strictly respects closed Vault Doors (never attempts to clip through closed vault doors).
      const nearRad = this.isNearRadiation(n.position);
      const wantsShelter = n.meta.faction !== 'mutante' && (this.raining || nearRad || night);
      if (wantsShelter) {
        const sheltered = nearRad
          ? this.world.hasVaultRoofOverhead(n.position.x, n.position.y, n.position.z)
          : this.isPositionUnderRoof(n.position.x, n.position.y, n.position.z);
        if (sheltered) {
          // Stay safely sheltered indoors until rain/radiation/night passes
          this.resetLimbPose(n);
          n.mesh.rotation.set(0, n.yaw, 0);
          continue;
        }
        const shelterSpot = this.findNearestShelterSpot(n.position, nearRad);
        if (shelterSpot) {
          this.walkUprightNpcToward(n, shelterSpot, nearRad ? 2.8 : 2.3, stepDt);
          continue;
        }
      }

      // 3. Peaceful Exploration (entering/exiting buildings & shelters through 2-block doors)
      n.waitTimer -= stepDt;
      const distGoal = Math.hypot(n.targetPos.x - n.position.x, n.targetPos.z - n.position.z);
      if (distGoal < 0.75 || n.waitTimer <= 0) {
        n.waitTimer = 3.5 + Math.random() * 4;
        const visitBed = Math.random() < 0.28 ? this.findNearestBed(n.position, 18) : null;
        if (visitBed) {
          n.targetPos.set(visitBed.x, visitBed.y, visitBed.z);
        } else {
          const rx = n.position.x + (Math.random() - 0.5) * 12;
          const rz = n.position.z + (Math.random() - 0.5) * 12;
          n.targetPos.set(rx, n.position.y, rz);
        }
      } else {
        this.walkUprightNpcToward(n, n.targetPos, n.meta.faction === 'aldeano' ? 1.85 : 2.35, stepDt);
      }
    }
  }

  private engageWithShotgun(n: LiveNpc, targetPos: THREE.Vector3, onHit: () => void, dt: number) {
    const d = n.position.distanceTo(targetPos);
    const range = n.shotgun ? 11.5 : 2.3;
    if (d <= range) {
      n.yaw = Math.atan2(targetPos.x - n.position.x, targetPos.z - n.position.z);
      n.mesh.rotation.set(0, n.yaw, 0);
      this.resetLimbPose(n);
      if (n.attackCooldown <= 0) {
        const cd = n.shotgun ? SHOTGUN_CATALOG[n.shotgun].cooldown * 1.35 : 1.0;
        n.attackCooldown = cd;
        n.recoilTimer = 0.16;
        if (n.shotgun) {
          sfx.playShotgun(false);
          this.spawnTracer(
            n.position.clone().add(new THREE.Vector3(0, 1.15, 0)),
            targetPos.clone().add(new THREE.Vector3(0, 1.0, 0)),
            0xfb923c
          );
        }
        onHit();
      }
      if (n.recoilTimer > 0) {
        n.rightArm.rotation.x = -0.9;
      }
    } else {
      this.walkUprightNpcToward(n, targetPos, 3.1, dt);
    }
  }

  private findNearestBed(pos: THREE.Vector3, maxDist: number): PlacedFurnitureRecord | null {
    let best: PlacedFurnitureRecord | null = null;
    let bestD = maxDist;
    for (const f of this.furnitureRecords) {
      if (!isBedFurniture(f.type)) continue;
      const d = Math.hypot(f.x - pos.x, f.z - pos.z);
      if (d < bestD) { bestD = d; best = f; }
    }
    return best;
  }

  private findNearestAvailableBed(
    pos: THREE.Vector3,
    maxDist: number,
    occupied: Set<string>
  ): PlacedFurnitureRecord | null {
    let best: PlacedFurnitureRecord | null = null;
    let bestD = maxDist;
    for (const f of this.furnitureRecords) {
      if (!isBedFurniture(f.type) || occupied.has(f.id)) continue;
      const d = Math.hypot(f.x - pos.x, f.z - pos.z);
      if (d < bestD) { bestD = d; best = f; }
    }
    return best;
  }

  private resetLimbPose(n: LiveNpc) {
    n.leftLeg.rotation.x = 0;
    n.rightLeg.rotation.x = 0;
    n.leftArm.rotation.x = 0;
    n.rightArm.rotation.x = n.shotgun ? -0.55 : 0;
  }

  private isPositionUnderRoof(x: number, y: number, z: number): boolean {
    return this.world.getHighestSolidY(x, z) > Math.floor(y) + 1.5;
  }

  private isNearRadiation(pos: THREE.Vector3): boolean {
    for (const z of this.nukes.radiationZones) {
      if (pos.distanceTo(z.center) <= z.radius + 10) return true;
    }
    return false;
  }

  /**
   * Finds a nearby covered building interior, doorway, or OPEN vault interior for shelter.
   * Respects closed vault doors (never directs NPCs through a closed vault door).
   */
  private findNearestShelterSpot(pos: THREE.Vector3, preferVault: boolean): THREE.Vector3 | null {
    // 1. If seeking vault shelter (radiation), check for an OPEN vault door nearby first!
    if (preferVault) {
      let bestOpenVault: THREE.Vector3 | null = null;
      let bestVD = 32;
      for (const vd of this.vaultDoors) {
        if (!vd.record.open || vd.openProgress < 0.92) continue;
        const d = Math.hypot(vd.record.x - pos.x, vd.record.z - pos.z);
        if (d < bestVD) {
          bestVD = d;
          // Target just inside the open vault doorway (-Z in door local space)
          const sin = Math.sin(vd.record.rotY);
          const cos = Math.cos(vd.record.rotY);
          bestOpenVault = new THREE.Vector3(
            vd.record.x - sin * 2.2,
            vd.record.y,
            vd.record.z - cos * 2.2
          );
        }
      }
      if (bestOpenVault) return bestOpenVault;
    }

    // 2. Check nearby roofed furniture spots (inside houses/buildings/open vaults)
    let bestSpot: THREE.Vector3 | null = null;
    let bestD = 24;
    for (const f of this.furnitureRecords) {
      if (f.type === 'consola_silo') continue;
      if (!this.isPositionUnderRoof(f.x, f.y, f.z)) continue;
      if (preferVault && !this.world.hasVaultRoofOverhead(f.x, f.y, f.z)) continue;
      const d = Math.hypot(f.x - pos.x, f.z - pos.z);
      if (d < bestD) {
        bestD = d;
        bestSpot = new THREE.Vector3(f.x, f.y, f.z);
      }
    }
    if (bestSpot) return bestSpot;

    // 3. Fallback: scan for nearby 2-block doorway leading under a roof
    const door = this.findNearbyDoorway(pos, Math.round(pos.y), 12);
    if (door) return door;

    return null;
  }

  /**
   * Checks if stepping onto (nx, nextY, nz) exposes an NPC to real hazards:
   * - Lava, Poison, Radioactive liquid, or any liquid
   * - Radioactive blocks (Uranium)
   * - High cliff drop-offs (>= 3 blocks down)
   * - Closed or moving Vault Doors
   */
  private isHazardousForNpc(nx: number, nextY: number, nz: number): boolean {
    if (this.isAnyVaultDoorBlocking(nx, nextY, nz, 0.34, 1.7)) return true;
    const below = this.world.getBlock(nx, nextY - 1, nz);
    const feet = this.world.getBlock(nx, nextY, nz);
    const head = this.world.getBlock(nx, nextY + 1, nz);
    if (
      BLOCK_CATALOG[below]?.liquid ||
      BLOCK_CATALOG[feet]?.liquid ||
      BLOCK_CATALOG[head]?.liquid ||
      BLOCK_CATALOG[below]?.radioactive ||
      BLOCK_CATALOG[feet]?.radioactive
    ) {
      return true;
    }
    return false;
  }

  /**
   * Evaluates whether an NPC at curY can safely step to (nx, nz),
   * enforcing STRICT 1-block max step-up, max 2-block safe step-down (avoids cliff drops),
   * solid vault door collision, and hazard avoidance!
   */
  private resolveNpcStepY(nx: number, curY: number, nz: number): number | null {
    // Auto-open 2-block wooden doors right ahead
    const aheadFoot = this.world.getBlock(nx, curY, nz);
    const aheadHead = this.world.getBlock(nx, curY + 1, nz);
    if (aheadFoot === BlockId.DoorClosed || aheadFoot === BlockId.DoorClosedTop) {
      this.toggleDoorAt(nx, curY, nz, true);
    } else if (aheadHead === BlockId.DoorClosed || aheadHead === BlockId.DoorClosedTop) {
      this.toggleDoorAt(nx, curY + 1, nz, true);
    }

    let nextY: number | null = null;
    const canWalkFlat = !this.world.isSolid(nx, curY, nz) && !this.world.isSolid(nx, curY + 1, nz);

    if (canWalkFlat) {
      if (this.world.isSolid(nx, curY - 1, nz)) {
        nextY = curY;
      } else if (this.world.isSolid(nx, curY - 2, nz)) {
        nextY = curY - 1;
      } else if (this.world.isSolid(nx, curY - 3, nz)) {
        nextY = curY - 2;
      }
      // Note: drops of 3+ blocks leave nextY === null so NPCs naturally avoid high cliff edges!
    } else {
      // STRICT 1-BLOCK MAX JUMP: only allow stepping up +1 if both (curY+1) and (curY+2) are clear!
      if (
        this.world.isSolid(nx, curY, nz) &&
        !this.world.isSolid(nx, curY + 1, nz) &&
        !this.world.isSolid(nx, curY + 2, nz)
      ) {
        nextY = curY + 1;
      }
    }

    if (nextY === null) return null;
    if (this.isHazardousForNpc(nx, nextY, nz)) return null;
    return nextY;
  }

  /**
   * Smart Grounded NPC movement (2.2.0):
   * - Obstacle & wall avoidance with angled detour steering + 2-block doorway seeking
   * - Avoids lava, toxic/radioactive liquids, and high cliff edges
   * - Strictly blocked by closed/moving Vault Doors
   * - Strictly 1-block max jump & 100% upright (+Y)
   */
  private walkUprightNpcToward(n: LiveNpc, goal: THREE.Vector3, speed: number, dt: number) {
    const dx = goal.x - n.position.x;
    const dz = goal.z - n.position.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.08) {
      this.resetLimbPose(n);
      return;
    }

    const curY = Math.round(n.position.y);
    const stepDist = speed * dt;
    const baseAngle = Math.atan2(dx, dz);

    if (n.steerTimer > 0) {
      n.steerTimer = Math.max(0, n.steerTimer - dt);
      if (n.steerTimer <= 0) n.steerAngle = 0;
    }

    // Try current steered heading first, then direct heading, then angled detours (±45°, ±90°, ±135°)
    const offsets =
      n.steerAngle !== 0
        ? [n.steerAngle, 0, Math.sign(n.steerAngle) * 1.35, -n.steerAngle, -Math.sign(n.steerAngle) * 1.57]
        : [0, 0.78, -0.78, 1.57, -1.57, 2.35, -2.35];

    let chosenX = n.position.x;
    let chosenZ = n.position.z;
    let chosenY: number | null = null;
    let chosenAngle = baseAngle;

    for (const off of offsets) {
      const ang = baseAngle + off;
      const probeDist = Math.max(stepDist, 0.42);
      const px = n.position.x + Math.sin(ang) * probeDist;
      const pz = n.position.z + Math.cos(ang) * probeDist;
      const candY = this.resolveNpcStepY(px, curY, pz);
      if (candY !== null) {
        const nx = n.position.x + Math.sin(ang) * stepDist;
        const nz = n.position.z + Math.cos(ang) * stepDist;
        const stepY = this.resolveNpcStepY(nx, curY, nz);
        if (stepY !== null) {
          chosenX = nx;
          chosenZ = nz;
          chosenY = stepY;
          chosenAngle = ang;
          if (off !== 0) {
            n.steerAngle = off;
            n.steerTimer = 0.9;
          }
          break;
        }
      }
    }

    if (chosenY === null) {
      // Blocked on all forward/side angles (e.g. closed vault door or wall): seek nearby 2-block doorway!
      n.stuckCount++;
      const doorGoal = this.findNearbyDoorway(n.position, curY, 8);
      if (doorGoal && doorGoal.distanceTo(n.position) > 0.7 && n.stuckCount < 4) {
        n.targetPos.copy(doorGoal);
      } else {
        n.waitTimer = 0;
        n.steerAngle = 0;
        n.stuckCount = 0;
      }
      this.resetLimbPose(n);
      return;
    }

    n.stuckCount = 0;
    n.position.set(chosenX, chosenY, chosenZ);
    n.yaw = chosenAngle;
    n.mesh.position.set(chosenX, chosenY, chosenZ);
    // STRICTLY UPRIGHT (+Y): ONLY rotate around Y!
    n.mesh.rotation.set(0, n.yaw, 0);

    // Smooth articulated limb walk cycle
    n.walkPhase += dt * speed * 3.8;
    const swing = Math.sin(n.walkPhase) * 0.55;
    n.leftLeg.rotation.x = swing;
    n.rightLeg.rotation.x = -swing;
    n.leftArm.rotation.x = -swing * 0.65;
    n.rightArm.rotation.x = n.shotgun ? -0.55 + swing * 0.15 : swing * 0.65;
  }

  private findNearbyDoorway(pos: THREE.Vector3, y: number, radius: number): THREE.Vector3 | null {
    const cx = Math.floor(pos.x);
    const cz = Math.floor(pos.z);
    let best: THREE.Vector3 | null = null;
    let bestD = radius + 1;
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dz = -radius; dz <= radius; dz++) {
        const b = this.world.getBlock(cx + dx, y, cz + dz);
        if (b === BlockId.DoorClosed || b === BlockId.DoorOpen) {
          const d = Math.hypot(dx, dz);
          if (d < bestD) {
            bestD = d;
            best = new THREE.Vector3(cx + dx + 0.5, y, cz + dz + 0.5);
          }
        }
      }
    }
    return best;
  }

  private updateAnimals(dt: number) {
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      if (a.hp <= 0) {
        if (a.type === 'oveja') {
          this.giveItem(
            { kind: 'block', id: String(BlockId.Wool), name: BLOCK_CATALOG[BlockId.Wool].name, icon: String(BlockId.Wool), blockId: BlockId.Wool },
            2
          );
          this.callbacks.onToast('Obtuviste 2× Lana de Oveja');
        }
        this.scene.remove(a.mesh);
        disposeObject3D(a.mesh);
        this.animals.splice(i, 1);
        continue;
      }

      a.waitTimer -= dt;
      const distGoal = Math.hypot(a.targetPos.x - a.position.x, a.targetPos.z - a.position.z);
      if (distGoal < 0.6 || a.waitTimer <= 0) {
        a.waitTimer = 3 + Math.random() * 4;
        const rx = a.position.x + (Math.random() - 0.5) * 9;
        const rz = a.position.z + (Math.random() - 0.5) * 9;
        a.targetPos.set(rx, this.world.getSurfaceY(rx, rz), rz);
        for (const l of a.legs) l.rotation.x = 0;
      } else {
        const dx = a.targetPos.x - a.position.x;
        const dz = a.targetPos.z - a.position.z;
        const len = Math.hypot(dx, dz);
        const nx = a.position.x + (dx / len) * a.meta.speed * dt;
        const nz = a.position.z + (dz / len) * a.meta.speed * dt;
        const sy = this.world.getSurfaceY(nx, nz);
        if (
          this.isAnyVaultDoorBlocking(nx, sy, nz, 0.45, 1.3) ||
          this.world.isLiquid(nx, sy - 1, nz) ||
          Math.abs(sy - a.position.y) > 1.5 ||
          this.world.getBlock(nx, sy, nz) === BlockId.Fence
        ) {
          a.waitTimer = 0;
          continue;
        }
        a.position.set(nx, sy, nz);
        a.yaw = Math.atan2(dx, dz);
        a.mesh.position.set(nx, sy, nz);
        a.mesh.rotation.set(0, a.yaw, 0);
        a.walkPhase += dt * a.meta.speed * 4.5;
        const sw = Math.sin(a.walkPhase) * 0.45;
        a.legs.forEach((leg, idx) => {
          leg.rotation.x = idx % 2 === 0 ? sw : -sw;
        });
      }
    }
  }

  private isPlacementAreaClear(item: HotbarItem, base: THREE.Vector3, rotSteps: 0 | 1 | 2 | 3): boolean {
    const bx = Math.floor(base.x);
    const by = Math.floor(base.y);
    const bz = Math.floor(base.z);

    if (item.kind === 'furniture') {
      if (this.world.isSolid(bx, by, bz)) return false;
      const distPlayer = Math.hypot(bx + 0.5 - this.playerPos.x, bz + 0.5 - this.playerPos.z);
      if (distPlayer < 0.65 && Math.abs(by - this.playerPos.y) < 1.5) return false;
      return true;
    }

    if (item.kind === 'structure') {
      const fp = getStructureFootprint(item.id as StructureId);
      const rot = (rx: number, rz: number): [number, number] => {
        if (rotSteps === 1) return [rz, -rx];
        if (rotSteps === 2) return [-rx, -rz];
        if (rotSteps === 3) return [-rz, rx];
        return [rx, rz];
      };
      // Lightweight sample across footprint ground/mid levels to indicate clear vs blocked at 60 FPS
      const stepX = Math.max(1, Math.floor((fp.maxX - fp.minX) / 4));
      const stepZ = Math.max(1, Math.floor((fp.maxZ - fp.minZ) / 4));
      let blockedCount = 0;
      for (let rx = fp.minX; rx <= fp.maxX; rx += stepX) {
        for (let rz = fp.minZ; rz <= fp.maxZ; rz += stepZ) {
          const [tx, tz] = rot(rx, rz);
          if (this.world.isSolid(bx + tx, by + 1, bz + tz)) {
            blockedCount++;
            if (blockedCount >= 3) return false;
          }
        }
      }
      return true;
    }
    return true;
  }

  private updateCameraAndHighlight() {
    if (this.activeCustomVehicle) {
      const cv = this.activeCustomVehicle;
      const behind = new THREE.Vector3(Math.sin(cv.yaw) * 8.2, 3.8, Math.cos(cv.yaw) * 8.2);
      this.camera.position.copy(cv.position).add(behind);
      this.camera.lookAt(cv.position.x, cv.position.y + 1.4, cv.position.z);
      this.highlightBox.visible = false;
      this.ghostPreview.hide();
      return;
    }
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      const dist = v.meta.domain === 'air' ? 10.5 : v.meta.domain === 'water' ? 11.5 : 7.2;
      const height = v.meta.domain === 'air' ? 4.2 : v.meta.domain === 'water' ? 4.8 : 3.4;
      const behind = new THREE.Vector3(Math.sin(v.yaw) * dist, height, Math.cos(v.yaw) * dist);
      this.camera.position.copy(v.position).add(behind);
      this.camera.lookAt(v.position.x, v.position.y + 1.2, v.position.z);
      this.highlightBox.visible = false;
      this.ghostPreview.hide();
      return;
    }

    const crouchOffset = this.input.down && !this.flying && !this.inLiquid ? -0.32 : 0;
    const shakeAmt = this.nukes.cameraShake * 0.28;
    const shakeX = shakeAmt > 0.002 ? (Math.random() - 0.5) * shakeAmt : 0;
    const shakeY = shakeAmt > 0.002 ? (Math.random() - 0.5) * shakeAmt : 0;
    this.camera.position.set(
      this.playerPos.x + shakeX,
      this.playerPos.y + 1.55 + crouchOffset + this.bobOffset + shakeY,
      this.playerPos.z
    );
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    const dir = this.getLookDirection();
    const hit = this.world.raycast(this.camera.position, dir, 8.5, false);
    if (hit) {
      this.highlightBox.visible = true;
      this.highlightBox.position.set(hit.blockPos.x + 0.5, hit.blockPos.y + 0.5, hit.blockPos.z + 0.5);
    } else {
      this.highlightBox.visible = false;
    }

    // Real-time semi-transparent Ghost Preview for Furniture, Consoles & Complete Buildings!
    const held = this.hotbar[this.activeSlot];
    if (held && (held.kind === 'furniture' || held.kind === 'structure')) {
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      let targetPos: THREE.Vector3;
      if (hit) {
        targetPos = hit.placePos.clone();
      } else {
        const dist = held.kind === 'structure' ? 8 : 3;
        const p = this.playerPos.clone().addScaledVector(forward, dist);
        targetPos = new THREE.Vector3(Math.floor(p.x), this.world.getSurfaceY(p.x, p.z), Math.floor(p.z));
      }
      const clear = this.isPlacementAreaClear(held, targetPos, this.placementRotationSteps);
      this.ghostPreview.update(held, targetPos, this.placementRotationSteps, clear);
    } else {
      this.ghostPreview.hide();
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
      timeOfDay: this.timeOfDay,
      isNight: this.isNight(),
      raining: this.raining,
      insideSealedVault: this.isInsideSealedShelter(this.playerPos),
      linkedBombCount: this.nukes.linkedBombs.length,
      settings: { ...this.settings },
      health: Math.round(this.health),
      hunger: Math.round(this.hunger),
      flying: this.flying,
      inLiquid: this.inLiquid,
      activeEffects: Array.from(this.activeEffects.values()).map((e) => ({ ...e })),
      hotbar: this.hotbar,
      bag: { ...this.bag },
      activeSlot: this.activeSlot,
      activeVehicle: this.activeVehicle,
      nearVehicle: this.activeVehicle ? null : this.findNearestVehicle(7.5),
      activeCustomVehicle: this.activeCustomVehicle,
      nearCustomVehicle: this.activeCustomVehicle ? null : this.findNearestCustomVehicle(7.5),
      screenFlashAlpha: this.nukes.screenFlashAlpha,
      armor: { ...this.armor },
      placementRotationDeg: this.placementRotationSteps * 90,
      miningProgress: this.miningProgress,
      vehicleLanded: this.isVehicleLanded(this.activeVehicle),
    });
  }

  public dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.ghostPreview.dispose();
    this.renderer.dispose();
  }
}
