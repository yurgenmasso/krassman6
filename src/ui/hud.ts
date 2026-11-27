import { BlockId, BuildingId, FurnitureId, InventoryCategory, VehicleId, WeaponId } from '../types';
import {
  BLOCK_CATALOG,
  ERAS,
  getEra,
  getUnlockedBlocks,
  getUnlockedBuildings,
  getUnlockedFurniture,
  getUnlockedVehicles,
  getUnlockedWeapons,
} from '../data/eras';
import { BUILDING_CATALOG } from '../engine/buildings';
import { FURNITURE_CATALOG } from '../mods/furniture';
import { VEHICLE_CATALOG } from '../mods/vehicles';
import { WEAPON_CATALOG } from '../mods/nukes';
import { EngineSnapshot, KrassmanEngine } from '../engine/gameEngine';
import { WORLD_X, WORLD_Z } from '../engine/voxelWorld';
import { bindTouchAndKeyboardControls } from './touchControls';
import { sfx } from '../audio/sfx';

export class GameHUD {
  private root: HTMLDivElement;
  private flashOverlay: HTMLDivElement;
  private toastContainer: HTMLDivElement;

  // Dynamic elements
  private resWood!: HTMLElement;
  private resStone!: HTMLElement;
  private resMetal!: HTMLElement;
  private resEnergy!: HTMLElement;
  private blueHpBar!: HTMLElement;
  private blueHpText!: HTMLElement;
  private redHpBar!: HTMLElement;
  private redHpText!: HTMLElement;
  private eraBadge!: HTMLElement;
  private evolveBtn!: HTMLButtonElement;
  private hotbarItems!: HTMLElement;
  private categoryTabs!: HTMLElement;
  private placeBtn!: HTMLButtonElement;
  private breakBtn!: HTMLButtonElement;
  private jumpBtn!: HTMLButtonElement;
  private recruitBtn!: HTMLButtonElement;
  private mountBtn!: HTMLButtonElement;
  private nitroBtn!: HTMLButtonElement;
  private airControls!: HTMLElement;
  private crosshair!: HTMLElement;
  private minimapCtx!: CanvasRenderingContext2D;

  private lastEraRendered = -1;
  private lastFreePractice = false;
  private lastCategoryRendered: InventoryCategory | '' = '';

  constructor(
    private uiRoot: HTMLElement,
    private engine: KrassmanEngine,
    private onOpenPause: () => void
  ) {
    this.flashOverlay = document.createElement('div');
    this.flashOverlay.className = 'fixed inset-0 pointer-events-none z-30 bg-amber-100 opacity-0';
    this.uiRoot.appendChild(this.flashOverlay);

    this.toastContainer = document.createElement('div');
    this.toastContainer.className =
      'fixed top-24 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 pointer-events-none w-[90%] max-w-md';
    this.uiRoot.appendChild(this.toastContainer);

    this.root = document.createElement('div');
    this.root.className = 'fixed inset-0 pointer-events-none flex flex-col justify-between p-2 sm:p-3';
    this.root.innerHTML = this.buildTemplate();
    this.uiRoot.appendChild(this.root);

    this.cacheRefs();
    this.bindEvents();
  }

  private buildTemplate(): string {
    return `
      <!-- Right-side full-area touch look zone (behind buttons) -->
      <div id="look-zone" class="fixed top-0 right-0 w-3/5 h-full pointer-events-auto z-0"></div>

      <!-- Center Crosshair -->
      <div id="crosshair" class="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10">
        <div class="w-4 h-4 rounded-full border-2 border-white/80 flex items-center justify-center shadow">
          <div class="w-1 h-1 rounded-full bg-amber-300"></div>
        </div>
      </div>

      <!-- TOP BAR -->
      <div class="relative z-20 flex items-start justify-between gap-2 pointer-events-none">
        <!-- Resources + Base HP -->
        <div class="flex flex-col gap-1.5 pointer-events-auto shrink-0">
          <div class="glass-panel rounded-2xl px-2.5 py-1.5 flex items-center gap-2 text-[11px] sm:text-xs font-bold shadow-lg whitespace-nowrap">
            <span title="Madera">🪵<span id="res-wood">0</span></span>
            <span title="Piedra">🪨<span id="res-stone">0</span></span>
            <span title="Metal">⚙️<span id="res-metal">0</span></span>
            <span title="Energía">⚡<span id="res-energy">0</span></span>
          </div>

          <div class="glass-panel rounded-2xl px-2.5 py-1.5 flex items-center gap-2 text-[11px] font-bold">
            <div class="w-24 sm:w-28">
              <div class="flex justify-between text-blue-300"><span>🔵 Azul</span><span id="blue-hp-txt">1000</span></div>
              <div class="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div id="blue-hp-bar" class="h-full bg-blue-500 transition-all" style="width:100%"></div>
              </div>
            </div>
            <div class="w-24 sm:w-28">
              <div class="flex justify-between text-rose-300"><span>🔴 Roja</span><span id="red-hp-txt">1000</span></div>
              <div class="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div id="red-hp-bar" class="h-full bg-rose-500 transition-all" style="width:100%"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Center Era Badge & Evolve Button -->
        <div class="flex flex-col items-center gap-1 pointer-events-auto">
          <div id="era-badge" class="glass-panel rounded-full px-3 py-1 text-xs font-black text-amber-200 shadow">
            Era 1: Edad de Piedra
          </div>
          <button id="btn-evolve" class="touch-btn px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-[11px] sm:text-xs shadow-lg">
            ⬆️ Evolucionar Era
          </button>
        </div>

        <!-- Right: Minimap + Pause -->
        <div class="flex items-start gap-2 pointer-events-auto">
          <canvas id="minimap" width="96" height="64" class="rounded-xl border border-slate-500/60 shadow-lg bg-slate-900/90 hidden sm:block"></canvas>
          <button id="btn-pause" class="touch-btn glass-panel w-11 h-11 rounded-2xl flex items-center justify-center text-lg shadow-lg">
            ⚙️
          </button>
        </div>
      </div>

      <!-- BOTTOM CONTROLS -->
      <div class="relative z-20 flex items-end justify-between gap-2 pointer-events-none">
        <!-- Left Virtual Joystick -->
        <div id="joystick-zone" class="pointer-events-auto w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-slate-900/45 border-2 border-white/25 flex items-center justify-center relative shrink-0">
          <div id="joystick-knob" class="w-12 h-12 rounded-full bg-white/80 shadow-lg border-2 border-cyan-300 pointer-events-none"></div>
        </div>

        <!-- Center Hotbar + Category Tabs -->
        <div class="pointer-events-auto flex-1 max-w-md lg:max-w-xl flex flex-col items-center gap-1.5 min-w-0 overflow-hidden">
          <div id="category-tabs" class="flex items-center gap-1 overflow-x-auto scrollbar-none w-full justify-start sm:justify-center px-1">
            ${(
              [
                ['bloques', '🧱 Bloques'],
                ['muebles', '🛋️ Muebles'],
                ['edificios', '🏛️ Edificios'],
                ['vehiculos', '🚗 Vehículos'],
                ['armas', '☢️ Armas'],
              ] as Array<[InventoryCategory, string]>
            )
              .map(
                ([cat, label]) => `
              <button data-cat="${cat}" class="cat-tab touch-btn px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap bg-slate-900/80 text-slate-200 border border-slate-600/70">
                ${label}
              </button>
            `
              )
              .join('')}
          </div>
          <div id="hotbar-items" class="glass-panel rounded-2xl p-1.5 flex items-center gap-1.5 overflow-x-auto scrollbar-none max-w-full">
          </div>
        </div>

        <!-- Right Touch Action Buttons -->
        <div class="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          <!-- Air altitude controls (shown only in airplanes/drones) -->
          <div id="air-controls" class="hidden gap-1.5">
            <button id="btn-fly-up" class="touch-btn px-3 py-2 rounded-xl bg-sky-500 text-slate-950 font-black text-xs shadow">⬆️ SUBIR</button>
            <button id="btn-fly-down" class="touch-btn px-3 py-2 rounded-xl bg-sky-700 text-white font-black text-xs shadow">⬇️ BAJAR</button>
          </div>

          <div class="flex items-center gap-1.5">
            <button id="btn-nitro" class="hidden touch-btn px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-orange-500 to-rose-500 text-white font-black text-xs shadow-lg">
              🔥 NITRO
            </button>
            <button id="btn-mount" class="hidden touch-btn px-3 py-2.5 rounded-2xl bg-cyan-500 text-slate-950 font-black text-xs shadow-lg">
              🚗 SUBIR
            </button>
            <button id="btn-recruit" class="touch-btn px-3 py-2.5 rounded-2xl bg-blue-600 text-white font-black text-xs shadow-lg">
              ⚔️ TROPA
            </button>
          </div>

          <div class="flex items-center gap-2">
            <button id="btn-jump" class="touch-btn w-13 h-13 rounded-2xl bg-slate-800/90 border border-slate-500 text-white font-black text-xs shadow-lg flex flex-col items-center justify-center">
              <span>⬆️</span><span class="text-[10px]">SALTAR</span>
            </button>
            <button id="btn-break" class="touch-btn w-14 h-14 rounded-2xl bg-rose-600/90 border border-rose-300/60 text-white font-black text-xs shadow-lg flex flex-col items-center justify-center">
              <span>⛏️</span><span class="text-[10px]">ROMPER</span>
            </button>
            <button id="btn-place" class="touch-btn w-16 h-16 rounded-2xl bg-emerald-500 border-2 border-emerald-200 text-slate-950 font-black text-xs shadow-xl flex flex-col items-center justify-center">
              <span class="text-lg">🧱</span><span class="text-[10px]">PONER</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private cacheRefs() {
    this.resWood = this.root.querySelector('#res-wood')!;
    this.resStone = this.root.querySelector('#res-stone')!;
    this.resMetal = this.root.querySelector('#res-metal')!;
    this.resEnergy = this.root.querySelector('#res-energy')!;
    this.blueHpBar = this.root.querySelector('#blue-hp-bar')!;
    this.blueHpText = this.root.querySelector('#blue-hp-txt')!;
    this.redHpBar = this.root.querySelector('#red-hp-bar')!;
    this.redHpText = this.root.querySelector('#red-hp-txt')!;
    this.eraBadge = this.root.querySelector('#era-badge')!;
    this.evolveBtn = this.root.querySelector('#btn-evolve')!;
    this.hotbarItems = this.root.querySelector('#hotbar-items')!;
    this.categoryTabs = this.root.querySelector('#category-tabs')!;
    this.placeBtn = this.root.querySelector('#btn-place')!;
    this.breakBtn = this.root.querySelector('#btn-break')!;
    this.jumpBtn = this.root.querySelector('#btn-jump')!;
    this.recruitBtn = this.root.querySelector('#btn-recruit')!;
    this.mountBtn = this.root.querySelector('#btn-mount')!;
    this.nitroBtn = this.root.querySelector('#btn-nitro')!;
    this.airControls = this.root.querySelector('#air-controls')!;
    this.crosshair = this.root.querySelector('#crosshair')!;
    const canvas = this.root.querySelector<HTMLCanvasElement>('#minimap')!;
    this.minimapCtx = canvas.getContext('2d')!;
  }

  private bindEvents() {
    const joyZone = this.root.querySelector<HTMLElement>('#joystick-zone')!;
    const joyKnob = this.root.querySelector<HTMLElement>('#joystick-knob')!;
    const lookZone = this.root.querySelector<HTMLElement>('#look-zone')!;
    bindTouchAndKeyboardControls(this.engine, joyZone, joyKnob, lookZone);

    this.root.querySelector('#btn-pause')?.addEventListener('click', () => {
      sfx.playButton();
      this.onOpenPause();
    });

    this.evolveBtn.addEventListener('click', () => {
      sfx.unlock();
      this.engine.tryEvolveEra();
    });

    this.placeBtn.addEventListener('click', () => {
      this.engine.performPlaceAction();
    });

    this.breakBtn.addEventListener('click', () => {
      this.engine.performBreakAction();
    });

    const holdButton = (el: HTMLElement, onChange: (down: boolean) => void) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        onChange(true);
      });
      const up = (e: Event) => {
        e.preventDefault();
        onChange(false);
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    };

    holdButton(this.jumpBtn, (d) => (this.engine.input.jump = d));
    holdButton(this.nitroBtn, (d) => (this.engine.input.nitro = d));
    holdButton(this.root.querySelector('#btn-fly-up')!, (d) => (this.engine.input.flyUp = d));
    holdButton(this.root.querySelector('#btn-fly-down')!, (d) => (this.engine.input.flyDown = d));

    this.recruitBtn.addEventListener('click', () => {
      sfx.unlock();
      this.engine.recruitAlliedTroop();
    });

    this.mountBtn.addEventListener('click', () => {
      sfx.unlock();
      this.engine.toggleVehicleMount();
    });

    this.categoryTabs.querySelectorAll<HTMLButtonElement>('.cat-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        sfx.playButton();
        this.engine.selectedCategory = tab.dataset.cat as InventoryCategory;
        this.renderHotbar(this.engine.playerEra, this.engine.freePractice, true);
      });
    });
  }

  public showToast(msg: string, tone: 'info' | 'warn' | 'success' | 'danger' = 'info') {
    const colors = {
      info: 'bg-slate-900/90 border-slate-500 text-slate-100',
      warn: 'bg-amber-950/90 border-amber-400 text-amber-200',
      success: 'bg-emerald-950/90 border-emerald-400 text-emerald-200',
      danger: 'bg-rose-950/95 border-rose-400 text-rose-100',
    };
    const el = document.createElement('div');
    el.className = `px-3.5 py-1.5 rounded-xl border text-xs font-bold shadow-xl text-center transition-opacity duration-300 ${colors[tone]}`;
    el.textContent = msg;
    this.toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 2800);
  }

  public update(snap: EngineSnapshot) {
    const fmt = (n: number) => {
      const v = Math.floor(n);
      return v >= 10000 ? `${(v / 1000).toFixed(1)}k` : String(v);
    };
    this.resWood.textContent = fmt(snap.resources.wood);
    this.resStone.textContent = fmt(snap.resources.stone);
    this.resMetal.textContent = fmt(snap.resources.metal);
    this.resEnergy.textContent = fmt(snap.resources.energy);

    const bPct = Math.max(0, Math.min(100, (snap.blueBaseHp / snap.blueBaseMaxHp) * 100));
    const rPct = Math.max(0, Math.min(100, (snap.redBaseHp / snap.redBaseMaxHp) * 100));
    this.blueHpBar.style.width = `${bPct}%`;
    this.blueHpText.textContent = String(snap.blueBaseHp);
    this.redHpBar.style.width = `${rPct}%`;
    this.redHpText.textContent = String(snap.redBaseHp);

    const era = getEra(snap.playerEra);
    this.eraBadge.textContent = `Era ${era.id}/10: ${era.name}`;
    this.eraBadge.style.borderColor = era.badgeColor;

    if (snap.playerEra < ERAS.length) {
      const next = getEra(snap.playerEra + 1);
      const can = this.engine.canAfford(next.cost);
      this.evolveBtn.textContent = `⬆️ Era ${next.id}: ${next.name} (🪵${next.cost.wood} 🪨${next.cost.stone} ⚙️${next.cost.metal} ⚡${next.cost.energy})`;
      this.evolveBtn.className = `touch-btn px-3 py-1.5 rounded-xl font-black text-[11px] shadow-lg ${
        can
          ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 animate-pulse'
          : 'bg-slate-800/90 text-slate-300 border border-slate-600'
      }`;
    } else {
      this.evolveBtn.textContent = '🧬 Era Máxima Alcanzada (10/10)';
      this.evolveBtn.className =
        'touch-btn px-3 py-1.5 rounded-xl font-black text-[11px] bg-emerald-700/80 text-emerald-100';
    }

    // Screen nuclear flash
    this.flashOverlay.style.opacity = String(snap.screenFlashAlpha);

    // Vehicle context buttons
    const inVeh = snap.activeVehicle;
    this.crosshair.classList.toggle('hidden', !!inVeh);
    this.breakBtn.classList.toggle('hidden', !!inVeh);
    this.jumpBtn.classList.toggle('hidden', !!inVeh);

    if (inVeh) {
      this.mountBtn.classList.remove('hidden');
      this.mountBtn.textContent = '🚪 BAJAR';
      this.nitroBtn.classList.toggle('hidden', !inVeh.meta.hasNitro);
      this.airControls.classList.toggle('hidden', inVeh.meta.domain !== 'air');
      this.airControls.classList.toggle('flex', inVeh.meta.domain === 'air');
      this.placeBtn.innerHTML = inVeh.meta.hasCannon
        ? '<span class="text-lg">💥</span><span class="text-[10px]">DISPARO</span>'
        : '<span class="text-lg">🚘</span><span class="text-[10px]">AUTO</span>';
    } else {
      this.airControls.classList.add('hidden');
      this.airControls.classList.remove('flex');
      this.nitroBtn.classList.add('hidden');
      if (snap.nearVehicle) {
        this.mountBtn.classList.remove('hidden');
        this.mountBtn.textContent = `${snap.nearVehicle.meta.icon} SUBIR`;
      } else {
        this.mountBtn.classList.add('hidden');
      }
      const actionMap: Record<InventoryCategory, [string, string]> = {
        bloques: ['🧱', 'PONER'],
        muebles: ['🛋️', 'PONER'],
        edificios: ['🏛️', 'CREAR'],
        vehiculos: ['🚗', 'CREAR'],
        armas: ['☢️', 'DETONAR'],
      };
      const [ic, lbl] = actionMap[this.engine.selectedCategory];
      this.placeBtn.innerHTML = `<span class="text-lg">${ic}</span><span class="text-[10px]">${lbl}</span>`;
    }

    this.recruitBtn.textContent = `⚔️ ${era.troop.name.split(' ')[0]} (${snap.allyCount})`;

    this.renderHotbar(snap.playerEra, snap.freePractice, false);
    this.drawMinimap(snap);
  }

  private renderHotbar(eraId: number, freePractice: boolean, force: boolean) {
    const cat = this.engine.selectedCategory;
    if (!force && eraId === this.lastEraRendered && freePractice === this.lastFreePractice && cat === this.lastCategoryRendered) {
      return;
    }
    this.lastEraRendered = eraId;
    this.lastFreePractice = freePractice;
    this.lastCategoryRendered = cat;

    // Highlight active category tab
    this.categoryTabs.querySelectorAll<HTMLButtonElement>('.cat-tab').forEach((t) => {
      const active = t.dataset.cat === cat;
      t.className = `cat-tab touch-btn px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap border ${
        active
          ? 'bg-cyan-400 text-slate-950 border-white'
          : 'bg-slate-900/80 text-slate-200 border-slate-600/70'
      }`;
    });

    this.hotbarItems.innerHTML = '';

    const addItemButton = (label: string, selected: boolean, iconHtml: string, onClick: () => void) => {
      const btn = document.createElement('button');
      btn.className = `touch-btn shrink-0 min-w-[54px] px-2 py-1 rounded-xl flex flex-col items-center justify-center border ${
        selected
          ? 'bg-amber-400/25 border-amber-300 text-amber-100'
          : 'bg-slate-800/75 border-slate-600/60 text-slate-200'
      }`;
      btn.innerHTML = `${iconHtml}<span class="text-[10px] font-bold truncate max-w-[60px] mt-0.5">${label}</span>`;
      btn.addEventListener('click', () => {
        sfx.playButton();
        onClick();
        this.renderHotbar(eraId, freePractice, true);
      });
      this.hotbarItems.appendChild(btn);
    };

    if (cat === 'bloques') {
      const unlocked = getUnlockedBlocks(eraId, freePractice);
      if (!unlocked.includes(this.engine.selectedBlock)) this.engine.selectedBlock = unlocked[0];
      for (const bId of unlocked) {
        const meta = BLOCK_CATALOG[bId];
        const preview = this.engine.tilePreviews.get(bId);
        const iconHtml = preview
          ? `<img src="${preview}" class="w-6 h-6 rounded-sm" style="image-rendering:pixelated" alt="${meta.name}" />`
          : `<div class="w-6 h-6 rounded-sm" style="background:${meta.iconColor}"></div>`;
        addItemButton(meta.name, this.engine.selectedBlock === bId, iconHtml, () => {
          this.engine.selectedBlock = bId;
        });
      }
      return;
    }

    if (cat === 'muebles') {
      const unlocked = getUnlockedFurniture(eraId, freePractice) as FurnitureId[];
      if (unlocked.length === 0) {
        this.hotbarItems.innerHTML = `<span class="text-xs text-slate-300 px-3 py-2">🔒 Se desbloquean en la Era 2 (Edad de Bronce)</span>`;
        return;
      }
      if (!unlocked.includes(this.engine.selectedFurniture)) this.engine.selectedFurniture = unlocked[0];
      for (const fId of unlocked) {
        const m = FURNITURE_CATALOG[fId];
        addItemButton(m.name, this.engine.selectedFurniture === fId, `<span class="text-lg">${m.icon}</span>`, () => {
          this.engine.selectedFurniture = fId;
        });
      }
      return;
    }

    if (cat === 'edificios') {
      const unlocked = getUnlockedBuildings(eraId, freePractice) as BuildingId[];
      if (!unlocked.includes(this.engine.selectedBuilding)) this.engine.selectedBuilding = unlocked[0];
      for (const bId of unlocked) {
        const m = BUILDING_CATALOG[bId];
        addItemButton(m.name, this.engine.selectedBuilding === bId, `<span class="text-lg">${m.icon}</span>`, () => {
          this.engine.selectedBuilding = bId;
        });
      }
      return;
    }

    if (cat === 'vehiculos') {
      const unlocked = getUnlockedVehicles(eraId, freePractice) as VehicleId[];
      if (unlocked.length === 0) {
        this.hotbarItems.innerHTML = `<span class="text-xs text-slate-300 px-3 py-2">🔒 Barcos en Era 2 • Autos en Era 5 • Aviones en Era 6</span>`;
        return;
      }
      if (!unlocked.includes(this.engine.selectedVehicle)) this.engine.selectedVehicle = unlocked[0];
      for (const vId of unlocked) {
        const m = VEHICLE_CATALOG[vId];
        addItemButton(m.name, this.engine.selectedVehicle === vId, `<span class="text-lg">${m.icon}</span>`, () => {
          this.engine.selectedVehicle = vId;
        });
      }
      return;
    }

    if (cat === 'armas') {
      const unlocked = getUnlockedWeapons(eraId, freePractice) as WeaponId[];
      if (unlocked.length === 0) {
        this.hotbarItems.innerHTML = `<span class="text-xs text-amber-200 px-3 py-2">☢️ TNT Pesada y Bombas/Misiles Nucleares en Era 7 (Era Atómica)</span>`;
        return;
      }
      if (!unlocked.includes(this.engine.selectedWeapon)) this.engine.selectedWeapon = unlocked[0];
      for (const wId of unlocked) {
        const m = WEAPON_CATALOG[wId];
        addItemButton(m.name, this.engine.selectedWeapon === wId, `<span class="text-lg">${m.icon}</span>`, () => {
          this.engine.selectedWeapon = wId;
        });
      }
    }
  }

  private drawMinimap(snap: EngineSnapshot) {
    const ctx = this.minimapCtx;
    const w = 96;
    const h = 64;
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, 0, w, h);

    // River band
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(42, 0, 12, h);

    // Bridges
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(40, 17, 16, 3);
    ctx.fillRect(40, 44, 16, 3);

    const sx = w / WORLD_X;
    const sz = h / WORLD_Z;

    // Blue & Red bases
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(snap.blueBasePos.x * sx - 3, snap.blueBasePos.z * sz - 3, 6, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(snap.redBasePos.x * sx - 3, snap.redBasePos.z * sz - 3, 6, 6);

    // Troops
    for (const t of snap.troopsMini) {
      ctx.fillStyle = t.team === 'blue' ? '#93c5fd' : '#fca5a5';
      ctx.fillRect(t.x * sx - 1, t.z * sz - 1, 2, 2);
    }

    // Player dot
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(snap.playerPos.x * sx, snap.playerPos.z * sz, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
}
