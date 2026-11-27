import * as THREE from 'three';
import {
  BlockId,
  BuildingId,
  Difficulty,
  FurnitureId,
  InventoryCategory,
  PlacedBuildingRecord,
  PlacedFurnitureRecord,
  Resources,
  SaveData,
  TroopConfig,
  VehicleId,
  WeaponId,
} from '../types';
import { BLOCK_CATALOG, ERAS, getEra } from '../data/eras';
import { createVoxelAtlas } from './textures';
import { BLUE_BASE_POS, RED_BASE_POS, VoxelWorld, WATER_LEVEL, WORLD_X, WORLD_Z } from './voxelWorld';
import { BUILDING_CATALOG, createBuildingMesh, LiveBuilding } from './buildings';
import { createFurnitureMesh, FURNITURE_CATALOG } from '../mods/furniture';
import { createVehicleMesh, LiveVehicle, VEHICLE_CATALOG } from '../mods/vehicles';
import { NukeSystem, WEAPON_CATALOG } from '../mods/nukes';
import { EnemyAI } from '../ai/enemyAI';
import { sfx } from '../audio/sfx';

const SAVE_KEY = 'krassman6_save_v1';

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}

interface TroopUnit {
  id: string;
  team: 'blue' | 'red';
  cfg: TroopConfig;
  mesh: THREE.Group;
  position: THREE.Vector3;
  hp: number;
  maxHp: number;
  attackCooldown: number;
}

interface Projectile {
  mesh: THREE.Mesh;
  start: THREE.Vector3;
  target: THREE.Vector3;
  progress: number;
  speed: number;
}

export interface EngineSnapshot {
  playerEra: number;
  enemyEra: number;
  difficulty: Difficulty;
  freePractice: boolean;
  resources: Resources;
  blueBaseHp: number;
  blueBaseMaxHp: number;
  redBaseHp: number;
  redBaseMaxHp: number;
  allyCount: number;
  enemyCount: number;
  activeVehicle: LiveVehicle | null;
  nearVehicle: LiveVehicle | null;
  screenFlashAlpha: number;
  paused: boolean;
  warEnded: 'none' | 'victory' | 'defeat';
  sandboxAfterWin: boolean;
  playerPos: { x: number; z: number; yaw: number };
  redBasePos: { x: number; z: number };
  blueBasePos: { x: number; z: number };
  troopsMini: Array<{ x: number; z: number; team: 'blue' | 'red' }>;
}

export interface EngineCallbacks {
  onSnapshot: (snap: EngineSnapshot) => void;
  onEraEvolved: (eraId: number) => void;
  onToast: (msg: string, tone?: 'info' | 'warn' | 'success' | 'danger') => void;
  onWarResult: (result: 'victory' | 'defeat') => void;
}

export class KrassmanEngine {
  public readonly scene = new THREE.Scene();
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly world: VoxelWorld;
  public readonly tilePreviews: Map<BlockId, string>;

  // Player state
  public playerPos = new THREE.Vector3(BLUE_BASE_POS.x - 4, 6, BLUE_BASE_POS.z + 4);
  public playerVel = new THREE.Vector3();
  public yaw = -Math.PI / 2; // facing +X towards river and Red Base
  public pitch = -0.15;
  public isGrounded = false;
  private bobPhase = 0;
  private bobOffset = 0;

  // Input state
  public input = {
    moveX: 0,
    moveZ: 0,
    jump: false,
    flyUp: false,
    flyDown: false,
    nitro: false,
  };

  // Selection state
  public selectedCategory: InventoryCategory = 'bloques';
  public selectedBlock: BlockId = BlockId.Wood;
  public selectedFurniture: FurnitureId = 'cama';
  public selectedBuilding: BuildingId = 'recolector';
  public selectedVehicle: VehicleId = 'barco_remo';
  public selectedWeapon: WeaponId = 'misil_nuclear';

  // Game progression
  public playerEra = 1;
  public difficulty: Difficulty = 'normal';
  public freePractice = false;
  public resources: Resources = { wood: 90, stone: 60, metal: 25, energy: 10 };
  public blueBaseHp = 1000;
  public blueBaseMaxHp = 1000;
  public redBaseHp = 1000;
  public redBaseMaxHp = 1000;
  public paused = true;
  public warEnded: 'none' | 'victory' | 'defeat' = 'none';
  public sandboxAfterWin = false;

  // Entities
  private furnitureRecords: PlacedFurnitureRecord[] = [];
  private furnitureMeshes = new Map<string, THREE.Group>();
  private buildings: LiveBuilding[] = [];
  private vehicles: LiveVehicle[] = [];
  public activeVehicle: LiveVehicle | null = null;
  private troops: TroopUnit[] = [];
  private projectiles: Projectile[] = [];
  private nukes: NukeSystem;
  private enemyAI: EnemyAI;

  // Visual helpers
  private highlightBox: THREE.LineSegments;
  private dirLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private clock = new THREE.Clock();
  private rafId = 0;
  private hudTimer = 0;
  private resourceTimer = 0;
  private saveTimer = 0;
  private engineSoundTimer = 0;

  constructor(private container: HTMLElement, private callbacks: EngineCallbacks) {
    this.camera = new THREE.PerspectiveCamera(
      65,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      260
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    // Strict mid-range Android optimization: max pixelRatio = 2
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // Lighting
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 0.85);
    this.scene.add(this.hemiLight);
    this.dirLight = new THREE.DirectionalLight(0xfffbeb, 0.9);
    this.dirLight.position.set(40, 75, 25);
    this.scene.add(this.dirLight);

    // Procedural voxel texture atlas & chunked world
    const atlas = createVoxelAtlas();
    this.tilePreviews = atlas.tilePreviews;
    this.world = new VoxelWorld(atlas.opaqueMaterial, atlas.transparentMaterial);
    this.scene.add(this.world.group);

    // Selection wireframe cube
    const boxGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02));
    this.highlightBox = new THREE.LineSegments(
      boxGeo,
      new THREE.LineBasicMaterial({ color: 0xfacc15 })
    );
    this.highlightBox.visible = false;
    this.scene.add(this.highlightBox);

    // Nuclear weapons system
    this.nukes = new NukeSystem(this.scene, this.world, (center, radius, damage) => {
      this.applyExplosionDamage(center, radius, damage);
    });

    // Enemy AI
    this.enemyAI = new EnemyAI({
      onSpawnEnemyWave: (era, count) => this.spawnEnemyWave(era, count),
      onEnemyEraUp: (era, name) => {
        sfx.playAlert();
        this.callbacks.onToast(`⚠️ La Base Roja avanzó a Era ${era}: ${name}`, 'warn');
        this.upgradeRedBaseVisual(era);
      },
      onBuildEnemyTower: (era) => {
        const tx = RED_BASE_POS.x - 6 - Math.random() * 4;
        const tz = RED_BASE_POS.z + (Math.random() > 0.5 ? 7 : -7);
        const ty = this.world.getSurfaceY(tx, tz);
        this.placeBuildingInternal('torre_defensiva', 'red', tx, ty, tz, era);
      },
    });

    this.applyEraAtmosphere(1);
    window.addEventListener('resize', this.handleResize);
    this.startLoop();
  }

  private handleResize = () => {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
  };

  public hasSavedGame(): boolean {
    try {
      return !!localStorage.getItem(SAVE_KEY);
    } catch {
      return false;
    }
  }

  public startNewGame(difficulty: Difficulty) {
    this.clearDynamicEntities();
    this.world.resetTerrain();
    this.difficulty = difficulty;
    this.playerEra = 1;
    this.freePractice = false;
    this.resources = { wood: 100, stone: 70, metal: 30, energy: 10 };
    this.blueBaseMaxHp = 1000;
    this.blueBaseHp = 1000;
    this.redBaseMaxHp = difficulty === 'dificil' ? 1400 : difficulty === 'facil' ? 800 : 1000;
    this.redBaseHp = this.redBaseMaxHp;
    this.warEnded = 'none';
    this.sandboxAfterWin = false;
    this.playerPos.set(BLUE_BASE_POS.x - 5, 7, BLUE_BASE_POS.z + 5);
    this.yaw = -Math.PI / 2;
    this.pitch = -0.15;

    // Place starter command centers
    this.placeBuildingInternal('centro_mando', 'blue', BLUE_BASE_POS.x, 6, BLUE_BASE_POS.z, 1);
    this.placeBuildingInternal('recolector', 'blue', BLUE_BASE_POS.x - 5, 6, BLUE_BASE_POS.z - 5, 1);
    this.placeBuildingInternal('centro_mando', 'red', RED_BASE_POS.x, 6, RED_BASE_POS.z, 1);

    this.enemyAI.reset(difficulty, 1);
    this.applyEraAtmosphere(1);
    this.paused = false;
    this.saveProgress();
    this.emitSnapshot();
    this.callbacks.onEraEvolved(1);
  }

  public loadSavedGame(): boolean {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw) as SaveData;
      this.clearDynamicEntities();
      this.world.resetTerrain();
      if (Array.isArray(data.modifiedBlocks)) {
        this.world.applySavedModifications(data.modifiedBlocks);
      }

      this.difficulty = data.difficulty || 'normal';
      this.playerEra = data.playerEra || 1;
      this.freePractice = !!data.freePractice;
      this.resources = data.resources || { wood: 100, stone: 70, metal: 30, energy: 10 };
      this.blueBaseHp = data.blueBaseHp ?? 1000;
      this.redBaseHp = data.redBaseHp ?? 1000;
      this.redBaseMaxHp = this.difficulty === 'dificil' ? 1400 : this.difficulty === 'facil' ? 800 : 1000;
      this.warEnded = this.redBaseHp <= 0 ? 'victory' : this.blueBaseHp <= 0 ? 'defeat' : 'none';
      this.sandboxAfterWin = this.warEnded === 'victory';

      if (data.playerPos) {
        this.playerPos.set(data.playerPos.x, data.playerPos.y, data.playerPos.z);
        this.yaw = data.playerPos.yaw;
        this.pitch = data.playerPos.pitch;
      }

      if (Array.isArray(data.furniture)) {
        for (const f of data.furniture) {
          this.restoreFurniture(f);
        }
      }

      if (Array.isArray(data.buildings) && data.buildings.length > 0) {
        for (const b of data.buildings) {
          this.restoreBuilding(b);
        }
      } else {
        this.placeBuildingInternal('centro_mando', 'blue', BLUE_BASE_POS.x, 6, BLUE_BASE_POS.z, this.playerEra);
        this.placeBuildingInternal('centro_mando', 'red', RED_BASE_POS.x, 6, RED_BASE_POS.z, data.enemyEra || 1);
      }

      this.enemyAI.reset(this.difficulty, data.enemyEra || 1);
      this.applyEraAtmosphere(this.playerEra);
      this.paused = false;
      this.emitSnapshot();
      this.callbacks.onToast('💾 Partida cargada automáticamente', 'success');
      return true;
    } catch {
      return false;
    }
  }

  public saveProgress() {
    try {
      const save: SaveData = {
        version: 1,
        timestamp: Date.now(),
        difficulty: this.difficulty,
        playerEra: this.playerEra,
        enemyEra: this.enemyAI.era,
        freePractice: this.freePractice,
        resources: { ...this.resources },
        playerPos: {
          x: this.playerPos.x,
          y: this.playerPos.y,
          z: this.playerPos.z,
          yaw: this.yaw,
          pitch: this.pitch,
        },
        blueBaseHp: this.blueBaseHp,
        redBaseHp: this.redBaseHp,
        modifiedBlocks: this.world.exportModifications(),
        furniture: this.furnitureRecords,
        buildings: this.buildings.map((b) => b.record),
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      // Ignore quota errors on restricted WebViews
    }
  }

  private clearDynamicEntities() {
    for (const m of this.furnitureMeshes.values()) {
      this.scene.remove(m);
      disposeObject3D(m);
    }
    this.furnitureMeshes.clear();
    this.furnitureRecords = [];

    for (const b of this.buildings) {
      this.scene.remove(b.mesh);
      disposeObject3D(b.mesh);
    }
    this.buildings = [];

    for (const v of this.vehicles) {
      this.scene.remove(v.mesh);
      disposeObject3D(v.mesh);
    }
    this.vehicles = [];
    this.activeVehicle = null;

    for (const t of this.troops) {
      this.scene.remove(t.mesh);
      disposeObject3D(t.mesh);
    }
    this.troops = [];

    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      disposeObject3D(p.mesh);
    }
    this.projectiles = [];
  }

  public setFreePractice(enabled: boolean) {
    this.freePractice = enabled;
    if (enabled) {
      this.resources = {
        wood: Math.max(this.resources.wood, 9999),
        stone: Math.max(this.resources.stone, 9999),
        metal: Math.max(this.resources.metal, 9999),
        energy: Math.max(this.resources.energy, 9999),
      };
      this.callbacks.onToast('🔓 Modo Práctica Libre activado: todo desbloqueado', 'success');
    } else {
      this.callbacks.onToast('🔒 Modo Práctica Libre desactivado', 'info');
    }
    this.saveProgress();
    this.emitSnapshot();
  }

  public setDifficulty(diff: Difficulty) {
    this.difficulty = diff;
    this.enemyAI.difficulty = diff;
    this.callbacks.onToast(`Dificultad IA: ${diff.toUpperCase()}`, 'info');
    this.emitSnapshot();
  }

  public canAfford(cost: Partial<Resources>): boolean {
    if (this.freePractice) return true;
    return (
      this.resources.wood >= (cost.wood || 0) &&
      this.resources.stone >= (cost.stone || 0) &&
      this.resources.metal >= (cost.metal || 0) &&
      this.resources.energy >= (cost.energy || 0)
    );
  }

  public spend(cost: Partial<Resources>): boolean {
    if (this.freePractice) return true;
    if (!this.canAfford(cost)) return false;
    this.resources.wood -= cost.wood || 0;
    this.resources.stone -= cost.stone || 0;
    this.resources.metal -= cost.metal || 0;
    this.resources.energy -= cost.energy || 0;
    return true;
  }

  public tryEvolveEra(): boolean {
    if (this.playerEra >= ERAS.length) {
      this.callbacks.onToast('¡Ya alcanzaste la Era 10: Edad Genética!', 'success');
      return false;
    }
    const nextEra = getEra(this.playerEra + 1);
    if (!this.spend(nextEra.cost)) {
      this.callbacks.onToast(
        `Te faltan recursos para ${nextEra.name} (🪵${nextEra.cost.wood} 🪨${nextEra.cost.stone} ⚙️${nextEra.cost.metal} ⚡${nextEra.cost.energy})`,
        'warn'
      );
      return false;
    }
    this.playerEra = nextEra.id;
    this.applyEraAtmosphere(this.playerEra);
    sfx.playEraUp();
    this.saveProgress();
    this.emitSnapshot();
    this.callbacks.onEraEvolved(this.playerEra);
    return true;
  }

  private applyEraAtmosphere(eraId: number) {
    const era = getEra(eraId);
    this.scene.background = new THREE.Color(era.skyColor);
    this.scene.fog = new THREE.Fog(era.fogColor, 48, 155);
  }

  public lookBy(dx: number, dy: number) {
    this.yaw -= dx * 0.0055;
    this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch - dy * 0.0045));
  }

  private getLookDirection(): THREE.Vector3 {
    const dir = new THREE.Vector3(0, 0, -1);
    const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
    dir.applyEuler(euler).normalize();
    return dir;
  }

  /**
   * Primary action: place selected block / furniture / building / vehicle / weapon
   */
  public performPlaceAction() {
    if (this.paused) return;
    sfx.unlock();

    if (this.activeVehicle) {
      this.fireVehicleWeapon();
      return;
    }

    const eye = this.playerPos.clone().add(new THREE.Vector3(0, 1.55, 0));
    const dir = this.getLookDirection();
    const hit = this.world.raycast(eye, dir, 10);

    if (this.selectedCategory === 'armas') {
      this.useSelectedWeapon(hit ? hit.blockPos : null);
      return;
    }

    if (this.selectedCategory === 'vehiculos') {
      this.spawnSelectedVehicle(hit ? hit.placePos : null);
      return;
    }

    if (!hit) {
      this.callbacks.onToast('Apunta al suelo o a un bloque cercano', 'info');
      return;
    }

    if (this.selectedCategory === 'bloques') {
      const p = hit.placePos;
      // Don't place inside player body
      const distPlayer = Math.hypot(p.x + 0.5 - this.playerPos.x, p.z + 0.5 - this.playerPos.z);
      if (distPlayer < 0.75 && p.y >= Math.floor(this.playerPos.y) && p.y <= Math.floor(this.playerPos.y + 1.6)) {
        return;
      }
      this.world.setBlock(p.x, p.y, p.z, this.selectedBlock);
      sfx.playBuild();
      return;
    }

    if (this.selectedCategory === 'muebles') {
      const meta = FURNITURE_CATALOG[this.selectedFurniture];
      if (!this.spend(meta.cost)) {
        this.callbacks.onToast(`Recursos insuficientes para ${meta.name}`, 'warn');
        return;
      }
      const rec: PlacedFurnitureRecord = {
        id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: this.selectedFurniture,
        x: hit.placePos.x + 0.5,
        y: hit.placePos.y,
        z: hit.placePos.z + 0.5,
        rotY: this.yaw,
      };
      this.restoreFurniture(rec);
      sfx.playBuild();
      this.callbacks.onToast(`${meta.icon} ${meta.name} colocado`, 'success');
      return;
    }

    if (this.selectedCategory === 'edificios') {
      const meta = BUILDING_CATALOG[this.selectedBuilding];
      if (!this.spend(meta.cost)) {
        this.callbacks.onToast(`Recursos insuficientes para ${meta.name}`, 'warn');
        return;
      }
      this.placeBuildingInternal(
        this.selectedBuilding,
        'blue',
        hit.placePos.x + 0.5,
        hit.placePos.y,
        hit.placePos.z + 0.5,
        this.playerEra
      );
      sfx.playBuild();
      this.callbacks.onToast(`${meta.icon} ${meta.name} construido`, 'success');
    }
  }

  /**
   * Break block at crosshair & harvest resources!
   */
  public performBreakAction() {
    if (this.paused || this.activeVehicle) return;
    sfx.unlock();
    const eye = this.playerPos.clone().add(new THREE.Vector3(0, 1.55, 0));
    const dir = this.getLookDirection();
    const hit = this.world.raycast(eye, dir, 9);
    if (!hit) return;

    if (hit.blockId === BlockId.BlueCore || hit.blockId === BlockId.RedCore) {
      this.callbacks.onToast('Los núcleos de base solo se destruyen en combate', 'warn');
      return;
    }

    // If player hits TNT or Nuke block, detonate it!
    if (hit.blockId === BlockId.TNT) {
      this.world.setBlock(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z, BlockId.Air);
      this.nukes.detonateAt(hit.blockPos.clone().addScalar(0.5), WEAPON_CATALOG.tnt_pesada);
      return;
    }
    if (hit.blockId === BlockId.NukeBlock) {
      this.world.setBlock(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z, BlockId.Air);
      this.nukes.detonateAt(hit.blockPos.clone().addScalar(0.5), WEAPON_CATALOG.bomba_nuclear);
      return;
    }

    this.world.setBlock(hit.blockPos.x, hit.blockPos.y, hit.blockPos.z, BlockId.Air);
    sfx.playBreak();

    // Grant resources based on broken block
    if (hit.blockId === BlockId.Wood || hit.blockId === BlockId.Planks || hit.blockId === BlockId.Leaves) {
      this.resources.wood += 8;
    } else if (hit.blockId === BlockId.GoldOre || hit.blockId === BlockId.Steel || hit.blockId === BlockId.Bronze) {
      this.resources.metal += 10;
    } else if (hit.blockId === BlockId.NeonTitanium || hit.blockId === BlockId.BioGlow) {
      this.resources.energy += 12;
      this.resources.metal += 6;
    } else {
      this.resources.stone += 6;
    }
  }

  private useSelectedWeapon(targetBlock: THREE.Vector3 | null) {
    const meta = WEAPON_CATALOG[this.selectedWeapon];
    if (!this.spend(meta.cost)) {
      this.callbacks.onToast(`Recursos insuficientes para ${meta.name}`, 'warn');
      return;
    }

    if (this.selectedWeapon === 'misil_nuclear') {
      const start = this.playerPos.clone().add(new THREE.Vector3(0, 2.5, 0));
      const target = targetBlock
        ? targetBlock.clone().addScalar(0.5)
        : RED_BASE_POS.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 1, (Math.random() - 0.5) * 6));
      this.nukes.launchMissile(start, target, meta);
      this.callbacks.onToast('🚀 ¡Misil Nuclear lanzado!', 'danger');
    } else {
      const pos = targetBlock
        ? targetBlock.clone().addScalar(0.5)
        : this.playerPos.clone().addScaledVector(this.getLookDirection(), 7);
      this.nukes.detonateAt(pos, meta);
      this.callbacks.onToast(`${meta.icon} ¡${meta.name} detonada!`, 'danger');
    }
  }

  private spawnSelectedVehicle(placePos: THREE.Vector3 | null) {
    const meta = VEHICLE_CATALOG[this.selectedVehicle];
    if (!this.spend(meta.cost)) {
      this.callbacks.onToast(`Recursos insuficientes para ${meta.name}`, 'warn');
      return;
    }

    let spawnPos: THREE.Vector3;
    if (meta.domain === 'water') {
      // Spawn in navigable river near player Z
      const riverX = 48 + Math.sin(this.playerPos.z * 0.09) * 3.5;
      spawnPos = new THREE.Vector3(riverX, WATER_LEVEL + 0.35, Math.max(8, Math.min(WORLD_Z - 8, this.playerPos.z)));
    } else if (placePos) {
      spawnPos = new THREE.Vector3(placePos.x + 0.5, placePos.y + 0.2, placePos.z + 0.5);
    } else {
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const p = this.playerPos.clone().addScaledVector(forward, 4);
      const sy = this.world.getSurfaceY(p.x, p.z);
      spawnPos = new THREE.Vector3(p.x, sy + 0.2, p.z);
    }

    const mesh = createVehicleMesh(meta.id);
    mesh.position.copy(spawnPos);
    mesh.rotation.y = this.yaw;
    this.scene.add(mesh);

    const v: LiveVehicle = {
      id: `v_${Date.now()}`,
      type: meta.id,
      meta,
      mesh,
      position: spawnPos,
      yaw: this.yaw,
      speed: 0,
      nitroActive: false,
      nitroEnergy: 100,
    };
    this.vehicles.push(v);
    this.activeVehicle = v; // Board immediately for instant fun!
    sfx.playBuild();
    this.callbacks.onToast(`${meta.icon} ¡Subiste a ${meta.name}!`, 'success');
    this.emitSnapshot();
  }

  public toggleVehicleMount() {
    if (this.activeVehicle) {
      // Disembark safely
      const v = this.activeVehicle;
      this.activeVehicle = null;
      this.playerPos.set(v.position.x + 2, this.world.getSurfaceY(v.position.x + 2, v.position.z) + 1.5, v.position.z);
      this.playerVel.set(0, 0, 0);
      this.callbacks.onToast('Bajaste del vehículo', 'info');
      this.emitSnapshot();
      return;
    }

    const near = this.findNearestVehicle(6.5);
    if (near) {
      this.activeVehicle = near;
      this.callbacks.onToast(`${near.meta.icon} Manejando ${near.meta.name}`, 'success');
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

  public fireVehicleWeapon() {
    const v = this.activeVehicle;
    if (!v || !v.meta.hasCannon) return;

    const forward = new THREE.Vector3(-Math.sin(v.yaw), 0, -Math.cos(v.yaw));
    const start = v.position.clone().add(new THREE.Vector3(0, 1.3, 0));
    const target = start.clone().addScaledVector(forward, 26);
    target.y = this.world.getSurfaceY(target.x, target.z);

    this.spawnProjectile(start, target, v.meta.era >= 9 ? 0x22d3ee : 0xf97316);
    if (v.meta.era >= 9) sfx.playLaser();
    else sfx.playCannon();

    this.applyExplosionDamage(target, 4.5, 65 + v.meta.era * 12);
  }

  public recruitAlliedTroop(): boolean {
    const era = getEra(this.playerEra);
    if (!this.spend(era.troop.cost)) {
      this.callbacks.onToast(`Te faltan recursos para reclutar ${era.troop.name}`, 'warn');
      return false;
    }
    const spawnX = BLUE_BASE_POS.x + 4 + (Math.random() - 0.5) * 3;
    const spawnZ = BLUE_BASE_POS.z + (Math.random() - 0.5) * 8;
    const spawnY = this.world.getSurfaceY(spawnX, spawnZ);
    this.spawnTroop('blue', era.troop, new THREE.Vector3(spawnX, spawnY, spawnZ));
    sfx.playButton();
    return true;
  }

  private spawnEnemyWave(eraId: number, count: number) {
    if (this.sandboxAfterWin) return;
    const era = getEra(eraId);
    const enemyCfg: TroopConfig = {
      ...era.troop,
      color: 0xdc2626,
      accentColor: 0xfca5a5,
    };
    for (let i = 0; i < count; i++) {
      const sx = RED_BASE_POS.x - 4 - Math.random() * 4;
      const sz = RED_BASE_POS.z + (Math.random() - 0.5) * 14;
      const sy = this.world.getSurfaceY(sx, sz);
      this.spawnTroop('red', enemyCfg, new THREE.Vector3(sx, sy, sz));
    }
    this.callbacks.onToast(`⚔️ ¡Oleada enemiga (${count} ${era.troop.name}) en camino!`, 'warn');
  }

  private spawnTroop(team: 'blue' | 'red', cfg: TroopConfig, pos: THREE.Vector3) {
    // Cap max troops for mobile performance
    if (this.troops.length >= 44) return;

    const g = new THREE.Group();
    const s = cfg.scale;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.65 * s, 0.9 * s, 0.45 * s),
      new THREE.MeshLambertMaterial({ color: cfg.color })
    );
    body.position.y = 0.85 * s;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.48 * s, 0.48 * s, 0.48 * s),
      new THREE.MeshLambertMaterial({ color: cfg.era >= 9 ? cfg.accentColor : 0xfde68a })
    );
    head.position.y = 1.55 * s;
    const weapon = new THREE.Mesh(
      new THREE.BoxGeometry(0.16 * s, 0.16 * s, 0.95 * s),
      new THREE.MeshLambertMaterial({ color: cfg.accentColor })
    );
    weapon.position.set(0.42 * s, 0.95 * s, -0.35 * s);
    g.add(body, head, weapon);
    g.position.copy(pos);
    this.scene.add(g);

    this.troops.push({
      id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      team,
      cfg,
      mesh: g,
      position: pos.clone(),
      hp: cfg.hp,
      maxHp: cfg.hp,
      attackCooldown: 0,
    });
  }

  private restoreFurniture(rec: PlacedFurnitureRecord) {
    const mesh = createFurnitureMesh(rec.type);
    mesh.position.set(rec.x, rec.y, rec.z);
    mesh.rotation.y = rec.rotY;
    this.scene.add(mesh);
    this.furnitureMeshes.set(rec.id, mesh);
    this.furnitureRecords.push(rec);
  }

  private placeBuildingInternal(
    type: BuildingId,
    team: 'blue' | 'red',
    x: number,
    y: number,
    z: number,
    era: number
  ) {
    const meta = BUILDING_CATALOG[type];
    const rec: PlacedBuildingRecord = {
      id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      team,
      x,
      y,
      z,
      hp: meta.maxHp,
      maxHp: meta.maxHp,
      era,
    };
    this.restoreBuilding(rec);
  }

  private restoreBuilding(rec: PlacedBuildingRecord) {
    const mesh = createBuildingMesh(rec.type, rec.team, rec.era);
    mesh.position.set(rec.x, rec.y, rec.z);
    this.scene.add(mesh);
    this.buildings.push({ record: rec, mesh, cooldown: 5 });
  }

  private upgradeRedBaseVisual(era: number) {
    const block =
      era >= 10
        ? BlockId.BioGlow
        : era >= 9
        ? BlockId.NeonTitanium
        : era >= 7
        ? BlockId.Bunker
        : era >= 5
        ? BlockId.Steel
        : BlockId.Brick;
    const bx = Math.floor(RED_BASE_POS.x);
    const bz = Math.floor(RED_BASE_POS.z);
    for (const sx of [-3, 3]) {
      for (const sz of [-3, 3]) {
        this.world.setBlock(bx + sx, 6, bz + sz, block, false, false);
        this.world.setBlock(bx + sx, 7, bz + sz, block, false, false);
        this.world.setBlock(bx + sx, 8, bz + sz, block, false, false);
      }
    }
    this.world.flushDirtyChunks();
  }

  private spawnProjectile(start: THREE.Vector3, target: THREE.Vector3, color: number) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, 0.65),
      new THREE.MeshBasicMaterial({ color })
    );
    mesh.position.copy(start);
    mesh.lookAt(target);
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      start: start.clone(),
      target: target.clone(),
      progress: 0,
      speed: 28,
    });
  }

  private applyExplosionDamage(center: THREE.Vector3, radius: number, damage: number) {
    // Damage enemy troops
    for (let i = this.troops.length - 1; i >= 0; i--) {
      const t = this.troops[i];
      const d = t.position.distanceTo(center);
      if (d <= radius && t.team === 'red') {
        t.hp -= damage * (1 - d / (radius * 1.25));
        if (t.hp <= 0) {
          this.scene.remove(t.mesh);
          disposeObject3D(t.mesh);
          this.troops.splice(i, 1);
        }
      }
    }

    // Damage Red Base if within radius
    const dRed = center.distanceTo(RED_BASE_POS);
    if (dRed <= radius + 4 && this.warEnded === 'none') {
      const dmg = Math.round(damage * Math.max(0.35, 1 - dRed / (radius + 6)));
      this.damageRedBase(dmg);
    }

    // Damage Red buildings
    for (let i = this.buildings.length - 1; i >= 0; i--) {
      const b = this.buildings[i];
      if (b.record.team !== 'red') continue;
      const bPos = new THREE.Vector3(b.record.x, b.record.y, b.record.z);
      if (bPos.distanceTo(center) <= radius + 2) {
        b.record.hp -= damage;
        if (b.record.hp <= 0 && b.record.type !== 'centro_mando') {
          this.scene.remove(b.mesh);
          disposeObject3D(b.mesh);
          this.buildings.splice(i, 1);
        }
      }
    }
  }

  private damageRedBase(amount: number) {
    if (this.warEnded !== 'none') return;
    this.redBaseHp = Math.max(0, this.redBaseHp - amount);
    if (this.redBaseHp <= 0) {
      this.warEnded = 'victory';
      sfx.playVictory();
      this.saveProgress();
      this.callbacks.onWarResult('victory');
      this.emitSnapshot();
    }
  }

  private damageBlueBase(amount: number) {
    if (this.warEnded !== 'none') return;
    this.blueBaseHp = Math.max(0, this.blueBaseHp - amount);
    if (this.blueBaseHp <= 0) {
      this.warEnded = 'defeat';
      sfx.playAlert();
      this.callbacks.onWarResult('defeat');
      this.emitSnapshot();
    }
  }

  public continueBuildingAfterVictory() {
    this.sandboxAfterWin = true;
    this.paused = false;
    this.emitSnapshot();
  }

  private startLoop() {
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      const rawDt = this.clock.getDelta();
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      if (!this.paused) {
        this.updatePlayerOrVehicle(dt);
        this.updateResourcesAndBuildings(dt);
        this.updateTroops(dt);
        this.updateProjectiles(dt);
        this.nukes.update(dt);
        this.enemyAI.update(dt, this.redBaseHp > 0 && !this.sandboxAfterWin);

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

  private updatePlayerOrVehicle(dt: number) {
    if (this.activeVehicle) {
      this.updateVehicleControl(this.activeVehicle, dt);
      return;
    }

    const speed = 7.4;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const move = new THREE.Vector3()
      .addScaledVector(forward, -this.input.moveZ)
      .addScaledVector(right, this.input.moveX);
    if (move.lengthSq() > 1) move.normalize();

    const prevX = this.playerPos.x;
    const prevZ = this.playerPos.z;
    const inWater = this.world.isWater(this.playerPos.x, this.playerPos.y + 0.4, this.playerPos.z);

    // Horizontal movement with body-only voxel collision
    const nextX = Math.max(1.5, Math.min(WORLD_X - 1.5, this.playerPos.x + move.x * speed * dt));
    if (!this.collidesBodyAt(nextX, this.playerPos.y, this.playerPos.z)) {
      this.playerPos.x = nextX;
    }
    const nextZ = Math.max(1.5, Math.min(WORLD_Z - 1.5, this.playerPos.z + move.z * speed * dt));
    if (!this.collidesBodyAt(this.playerPos.x, this.playerPos.y, nextZ)) {
      this.playerPos.z = nextZ;
    }

    const horizSpeed = dt > 0 ? Math.hypot(this.playerPos.x - prevX, this.playerPos.z - prevZ) / dt : 0;

    // Grounded check with small epsilon (0.04) to prevent micro-bouncing when idle
    const GROUND_EPS = 0.04;
    const floorTop = this.getFloorTopAt(this.playerPos.x, this.playerPos.y, this.playerPos.z, GROUND_EPS);

    if (inWater) {
      this.isGrounded = false;
      this.playerVel.y = this.input.jump ? 4.8 : -1.2;
      const nextY = this.playerPos.y + this.playerVel.y * dt;
      if (this.playerVel.y < 0 && this.hasFloorContact(this.playerPos.x, nextY, this.playerPos.z)) {
        this.playerPos.y = Math.floor(nextY) + 1;
        this.playerVel.y = 0;
        this.isGrounded = true;
      } else {
        this.playerPos.y = Math.max(1.5, nextY);
      }
    } else if (floorTop !== null && this.playerVel.y <= 0 && Math.abs(this.playerPos.y - floorTop) <= GROUND_EPS + 0.02) {
      // Firmly grounded: zero vertical velocity, exact floor snap, zero bounce
      this.playerPos.y = floorTop;
      this.playerVel.y = 0;
      this.isGrounded = true;
      if (this.input.jump) {
        this.playerVel.y = 7.9;
        this.isGrounded = false;
      }
    } else {
      // Airborne
      this.isGrounded = false;
      this.playerVel.y -= 20 * dt;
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

    // Smooth walk head-bobbing ONLY when moving horizontally (> 0.05) on ground
    if (this.isGrounded && horizSpeed > 0.05) {
      this.bobPhase += dt * 9.5;
      const targetBob = Math.sin(this.bobPhase) * 0.045;
      this.bobOffset += (targetBob - this.bobOffset) * Math.min(1, dt * 14);
    } else {
      this.bobOffset += (0 - this.bobOffset) * Math.min(1, dt * 14);
      if (Math.abs(this.bobOffset) < 0.0005) this.bobOffset = 0;
    }
  }

  private getFloorTopAt(x: number, y: number, z: number, eps: number): number | null {
    const r = 0.28;
    const probeY = y - eps;
    const blockY = Math.floor(probeY);
    for (const dx of [-r, r]) {
      for (const dz of [-r, r]) {
        if (this.world.isSolid(x + dx, blockY, z + dz)) {
          return blockY + 1;
        }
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
    // Steering with left/right joystick
    v.yaw -= this.input.moveX * 2.1 * dt;
    this.yaw = v.yaw;

    const throttle = -this.input.moveZ;
    const nitroOn = this.input.nitro && v.meta.hasNitro && v.nitroEnergy > 2 && Math.abs(throttle) > 0.1;
    if (nitroOn && !v.nitroActive) {
      sfx.playNitro();
    }
    v.nitroActive = nitroOn;
    if (nitroOn) v.nitroEnergy = Math.max(0, v.nitroEnergy - 32 * dt);
    else v.nitroEnergy = Math.min(100, v.nitroEnergy + 14 * dt);

    const maxSpd = v.meta.speed * (nitroOn ? v.meta.nitroMultiplier : 1);
    const targetSpeed = throttle * maxSpd;
    v.speed += (targetSpeed - v.speed) * Math.min(1, dt * 4.5);

    const forward = new THREE.Vector3(-Math.sin(v.yaw), 0, -Math.cos(v.yaw));
    const nx = Math.max(2, Math.min(WORLD_X - 2, v.position.x + forward.x * v.speed * dt));
    const nz = Math.max(2, Math.min(WORLD_Z - 2, v.position.z + forward.z * v.speed * dt));

    if (v.meta.domain === 'water') {
      // Boats glide smoothly on water
      if (this.world.isWater(nx, WATER_LEVEL, nz)) {
        v.position.x = nx;
        v.position.z = nz;
      }
      v.position.y = WATER_LEVEL + 0.35 + Math.sin(performance.now() * 0.004) * 0.08;
    } else if (v.meta.domain === 'land') {
      const sy = this.world.getSurfaceY(nx, nz);
      const isWaterTile = this.world.isWater(nx, sy - 1, nz);
      if (!isWaterTile && Math.abs(sy - v.position.y) <= 2.2) {
        v.position.x = nx;
        v.position.z = nz;
        v.position.y += (sy - v.position.y) * Math.min(1, dt * 10);
      } else {
        v.speed *= 0.5;
      }
    } else {
      // Airplanes & Drones: full 3D flight with altitude up/down controls!
      v.position.x = nx;
      v.position.z = nz;
      const climb = (this.input.flyUp ? 1 : 0) - (this.input.flyDown ? 1 : 0);
      const minY = this.world.getSurfaceY(nx, nz) + 0.6;
      v.position.y = Math.max(minY, Math.min(26, v.position.y + climb * 9.5 * dt));
    }

    v.mesh.position.copy(v.position);
    v.mesh.rotation.y = v.yaw;
    this.playerPos.copy(v.position);

    // Subtle procedural engine pulse
    if (Math.abs(v.speed) > 1.5) {
      this.engineSoundTimer += dt;
      if (this.engineSoundTimer >= 0.19) {
        this.engineSoundTimer = 0;
        sfx.playEnginePulse(Math.min(1, Math.abs(v.speed) / v.meta.speed), v.meta.domain === 'air');
      }
    }
  }

  private updateCameraAndHighlight() {
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      const dist = v.meta.domain === 'air' ? 9.5 : 7.5;
      const height = v.meta.domain === 'air' ? 4.2 : 3.8;
      const behind = new THREE.Vector3(Math.sin(v.yaw) * dist, height, Math.cos(v.yaw) * dist);
      this.camera.position.copy(v.position).add(behind);
      this.camera.lookAt(v.position.x, v.position.y + 1.2, v.position.z);
      this.highlightBox.visible = false;
      return;
    }

    this.camera.position.set(this.playerPos.x, this.playerPos.y + 1.55 + this.bobOffset, this.playerPos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    const hit = this.world.raycast(this.camera.position, this.getLookDirection(), 9);
    if (hit) {
      this.highlightBox.visible = true;
      this.highlightBox.position.set(hit.blockPos.x + 0.5, hit.blockPos.y + 0.5, hit.blockPos.z + 0.5);
    } else {
      this.highlightBox.visible = false;
    }
  }

  private updateResourcesAndBuildings(dt: number) {
    this.resourceTimer += dt;
    if (this.resourceTimer >= 2.0) {
      this.resourceTimer = 0;
      // Passive base trickle
      this.resources.wood += 4 + this.playerEra;
      this.resources.stone += 3 + this.playerEra;
      this.resources.metal += 1 + Math.floor(this.playerEra * 1.4);
      if (this.playerEra >= 3) this.resources.energy += Math.floor(this.playerEra * 1.2);
    }

    for (const b of this.buildings) {
      b.cooldown -= dt;
      if (b.cooldown > 0) continue;

      if (b.record.team === 'blue') {
        if (b.record.type === 'recolector') {
          b.cooldown = 3.0;
          this.resources.wood += 6 + this.playerEra;
          this.resources.stone += 5 + this.playerEra;
          this.resources.metal += 4 + this.playerEra;
          if (this.playerEra >= 4) this.resources.energy += 4 + this.playerEra;
        } else if (b.record.type === 'cuartel') {
          b.cooldown = 14.0;
          const era = getEra(this.playerEra);
          this.spawnTroop('blue', era.troop, new THREE.Vector3(b.record.x + 2, b.record.y, b.record.z));
        } else if (b.record.type === 'laboratorio_genetico') {
          b.cooldown = 2.5;
          this.resources.energy += 18;
          if (this.blueBaseHp < this.blueBaseMaxHp && this.warEnded === 'none') {
            this.blueBaseHp = Math.min(this.blueBaseMaxHp, this.blueBaseHp + 20);
          }
        }
      }

      if (b.record.type === 'torre_defensiva') {
        b.cooldown = 1.1;
        const bPos = new THREE.Vector3(b.record.x, b.record.y + 4.5, b.record.z);
        const target = this.findNearestEnemyTroop(bPos, b.record.team, 17);
        if (target) {
          const isLaser = (b.record.team === 'blue' ? this.playerEra : this.enemyAI.era) >= 9;
          this.spawnProjectile(bPos, target.position.clone().add(new THREE.Vector3(0, 1, 0)), isLaser ? 0x22d3ee : 0xfacc15);
          if (isLaser) sfx.playLaser();
          target.hp -= isLaser ? 42 : 22;
        }
      }
    }
  }

  private findNearestEnemyTroop(pos: THREE.Vector3, myTeam: 'blue' | 'red', maxRange: number): TroopUnit | null {
    let best: TroopUnit | null = null;
    let bestD = maxRange;
    for (const t of this.troops) {
      if (t.team === myTeam || t.hp <= 0) continue;
      const d = t.position.distanceTo(pos);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  }

  private updateTroops(dt: number) {
    for (let i = this.troops.length - 1; i >= 0; i--) {
      const t = this.troops[i];
      if (t.hp <= 0) {
        this.scene.remove(t.mesh);
        disposeObject3D(t.mesh);
        this.troops.splice(i, 1);
        continue;
      }

      // Era 10 Bio-Regeneration
      if (t.cfg.bioRegen && t.hp < t.maxHp) {
        t.hp = Math.min(t.maxHp, t.hp + t.cfg.bioRegen * dt);
      }

      t.attackCooldown = Math.max(0, t.attackCooldown - dt);

      const enemyBase = t.team === 'blue' ? RED_BASE_POS : BLUE_BASE_POS;
      const enemyTroop = this.findNearestEnemyTroop(t.position, t.team, Math.max(12, t.cfg.range));

      if (enemyTroop) {
        const d = t.position.distanceTo(enemyTroop.position);
        if (d <= t.cfg.range) {
          t.mesh.lookAt(enemyTroop.position.x, t.position.y, enemyTroop.position.z);
          if (t.attackCooldown <= 0) {
            t.attackCooldown = 0.9;
            enemyTroop.hp -= t.cfg.damage;
            if (t.cfg.ranged) {
              this.spawnProjectile(
                t.position.clone().add(new THREE.Vector3(0, 1.1, 0)),
                enemyTroop.position.clone().add(new THREE.Vector3(0, 1.0, 0)),
                t.cfg.accentColor
              );
            }
          }
          continue;
        }
        this.moveTroopToward(t, enemyTroop.position, dt);
        continue;
      }

      // March toward enemy base (steering toward nearest bridge if crossing river)
      const distBase = t.position.distanceTo(enemyBase);
      if (distBase <= Math.max(4.5, t.cfg.range)) {
        if (t.attackCooldown <= 0) {
          t.attackCooldown = 1.0;
          if (t.team === 'blue') this.damageRedBase(t.cfg.damage);
          else this.damageBlueBase(t.cfg.damage);
          if (t.cfg.ranged) {
            this.spawnProjectile(
              t.position.clone().add(new THREE.Vector3(0, 1.1, 0)),
              enemyBase.clone().add(new THREE.Vector3(0, 2, 0)),
              t.cfg.accentColor
            );
          }
        }
      } else {
        const goal = this.getBridgeWaypoint(t.position, enemyBase);
        this.moveTroopToward(t, goal, dt);
      }
    }
  }

  private getBridgeWaypoint(pos: THREE.Vector3, target: THREE.Vector3): THREE.Vector3 {
    // If on opposite side of river (x=48), steer toward bridge at z=18 or z=45
    const crossesRiver = (pos.x < 37 && target.x > 58) || (pos.x > 59 && target.x < 38);
    if (crossesRiver) {
      const bridgeZ = Math.abs(pos.z - 18) < Math.abs(pos.z - 45) ? 18 : 45;
      if (Math.abs(pos.z - bridgeZ) > 2.2) {
        return new THREE.Vector3(pos.x < 48 ? 37 : 59, 6, bridgeZ);
      }
      return new THREE.Vector3(pos.x < 48 ? 61 : 35, 6, bridgeZ);
    }
    return target;
  }

  private moveTroopToward(t: TroopUnit, goal: THREE.Vector3, dt: number) {
    const dx = goal.x - t.position.x;
    const dz = goal.z - t.position.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.1) return;
    const step = t.cfg.speed * dt;
    t.position.x = Math.max(2, Math.min(WORLD_X - 2, t.position.x + (dx / len) * step));
    t.position.z = Math.max(2, Math.min(WORLD_Z - 2, t.position.z + (dz / len) * step));
    const sy = this.world.getSurfaceY(t.position.x, t.position.z);
    t.position.y = sy;
    t.mesh.position.copy(t.position);
    t.mesh.lookAt(goal.x, t.position.y, goal.z);
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const totalDist = Math.max(0.5, p.start.distanceTo(p.target));
      p.progress += (p.speed * dt) / totalDist;
      p.mesh.position.lerpVectors(p.start, p.target, Math.min(1, p.progress));
      if (p.progress >= 1) {
        this.scene.remove(p.mesh);
        disposeObject3D(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  public emitSnapshot() {
    let allyCount = 0;
    let enemyCount = 0;
    const troopsMini: Array<{ x: number; z: number; team: 'blue' | 'red' }> = [];
    for (const t of this.troops) {
      if (t.team === 'blue') allyCount++;
      else enemyCount++;
      troopsMini.push({ x: t.position.x, z: t.position.z, team: t.team });
    }

    this.callbacks.onSnapshot({
      playerEra: this.playerEra,
      enemyEra: this.enemyAI.era,
      difficulty: this.difficulty,
      freePractice: this.freePractice,
      resources: { ...this.resources },
      blueBaseHp: Math.round(this.blueBaseHp),
      blueBaseMaxHp: this.blueBaseMaxHp,
      redBaseHp: Math.round(this.redBaseHp),
      redBaseMaxHp: this.redBaseMaxHp,
      allyCount,
      enemyCount,
      activeVehicle: this.activeVehicle,
      nearVehicle: this.activeVehicle ? null : this.findNearestVehicle(6.5),
      screenFlashAlpha: this.nukes.screenFlashAlpha,
      paused: this.paused,
      warEnded: this.warEnded,
      sandboxAfterWin: this.sandboxAfterWin,
      playerPos: { x: this.playerPos.x, z: this.playerPos.z, yaw: this.yaw },
      redBasePos: { x: RED_BASE_POS.x, z: RED_BASE_POS.z },
      blueBasePos: { x: BLUE_BASE_POS.x, z: BLUE_BASE_POS.z },
      troopsMini,
    });
  }

  public dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
  }
}
