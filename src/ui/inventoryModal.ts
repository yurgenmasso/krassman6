import { ArmorSlot, ArmorTier, BlockId, HotbarItem, InventoryTab, ShotgunId } from '../types';
import { FULL_TITLE, MAX_CUSTOM_BLOCKS } from '../config/version';
import {
  ARMOR_TIERS,
  BASIC_BLOCKS,
  BLOCK_CATALOG,
  BUCKET_ITEMS,
  CONCRETE_BLOCKS,
  CROP_SEEDS,
  FOOD_ITEMS,
  MINERAL_BLOCKS,
  SHOTGUN_CATALOG,
  TOOLS_CATALOG,
} from '../data/catalog';
import { CRAFTING_RECIPES } from '../data/crafting';
import { FURNITURE_LIST } from '../mods/furniture';
import { VEHICLE_LIST } from '../mods/vehicles';
import { NUKE_LIST } from '../mods/nukes';
import { STRUCTURE_LIST } from '../world/structures';
import { NPC_LIST } from '../mods/npcs';
import { ANIMAL_LIST } from '../mods/animals';
import { KrassmanEngine } from '../engine/gameEngine';
import { sfx } from '../audio/sfx';

const DESIGNER_PALETTE = [
  '#ffffff', '#cbd5e1', '#475569', '#0f172a',
  '#ef4444', '#f97316', '#facc15', '#84cc16',
  '#22c55e', '#14b8a6', '#38bdf8', '#2563eb',
  '#8b5cf6', '#ec4899', '#92400e', '#fde68a',
];

const DESIGNER_GRID = 34;
const DESIGNER_CELL_PX = 8; // 34 * 8 = 272px canvas

export class InventoryModal {
  private overlay: HTMLDivElement;
  private activeTab: InventoryTab = 'basicos';
  private showDesigner = false;

  // 34x34 Block Creator state (same UI, tools & MAX_CUSTOM_BLOCKS = 20!)
  private pixels: string[] = Array(DESIGNER_GRID * DESIGNER_GRID).fill('#38bdf8');
  private selectedColor = '#ef4444';
  private tool: 'pencil' | 'eraser' | 'fill' = 'pencil';
  private blockName = 'Mi Bloque 1';
  private isPainting = false;

  constructor(private uiRoot: HTMLElement, private engine: KrassmanEngine) {
    this.overlay = document.createElement('div');
    this.overlay.className =
      'fixed inset-0 z-40 hidden items-center justify-center bg-black/70 p-2 sm:p-4 pointer-events-auto';
    this.uiRoot.appendChild(this.overlay);
  }

  public open(initialTab?: InventoryTab) {
    this.engine.paused = true;
    this.showDesigner = false;
    if (initialTab) {
      this.activeTab = initialTab;
    } else if (this.engine.settings.mode === 'supervivencia' && this.activeTab === 'basicos') {
      this.activeTab = 'crafteo_basico';
    }
    this.overlay.classList.remove('hidden');
    this.overlay.classList.add('flex');
    this.render();
  }

  public close() {
    this.overlay.classList.add('hidden');
    this.overlay.classList.remove('flex');
    this.overlay.innerHTML = '';
    this.engine.paused = false;
  }

  private render() {
    if (this.showDesigner) {
      this.renderBlockDesigner();
      return;
    }

    const isSurvival = this.engine.settings.mode === 'supervivencia';
    const creativeTabs: Array<[InventoryTab, string, string]> = [
      ['basicos', '🧱', 'Básicos'],
      ['cultivos', '🌾', 'Cultivos y Comida'],
      ['minerales', '💎', 'Minerales (7)'],
      ['cubos', '🪣', 'Cubos Líquidos (8)'],
      ['armas', '🔫', 'Escopetas y Nukes'],
      ['muebles', '🎮', 'Muebles y Consolas'],
      ['vehiculos', '✈️', 'Vehículos (4)'],
      ['edificios', '🛡️', 'Edificios y Refugios'],
      ['seres', '🪖', 'Personas y Animales'],
      ['crafteo_basico', '🔨', 'Crafteo Básico'],
      ['crafteo_avanzado', '🛠️', 'Crafteo Avanzado'],
      ['creador', '🎨', `Creador (${MAX_CUSTOM_BLOCKS})`],
    ];

    const survivalTabs: Array<[InventoryTab, string, string]> = [
      ['crafteo_basico', '🔨', 'Crafteo Básico'],
      ['crafteo_avanzado', '🛠️', 'Crafteo Avanzado'],
      ['creador', '🎨', `Creador (${MAX_CUSTOM_BLOCKS})`],
    ];

    const tabs = isSurvival ? survivalTabs : creativeTabs;
    const armor = this.engine.armor;
    const antiRad = this.engine.hasAntiRadiationArmor();

    this.overlay.innerHTML = `
      <div class="inv-panel w-full max-w-5xl h-[92vh] max-h-[560px] flex flex-col p-2.5 sm:p-3">
        <div class="flex items-center justify-between pb-2 border-b-2 border-[#8a734a] shrink-0">
          <div class="flex items-center gap-2">
            <span class="font-black text-sm sm:text-base">📦 INVENTARIO — ${FULL_TITLE}</span>
            <span class="text-[11px] bg-[#b89f72] px-2 py-0.5 border border-[#5c4028] font-bold">
              Ranura #${this.engine.activeSlot + 1} • ${isSurvival ? 'Supervivencia' : 'Creativo'}
            </span>
          </div>
          <button id="inv-close" class="inv-slot px-3 py-1 font-black text-xs hover:bg-[#f5d784]">✕ CERRAR</button>
        </div>

        <div class="flex-1 flex gap-2.5 pt-2 min-h-0 overflow-hidden">
          <!-- LEFT HALF -->
          <div class="flex-[1.65] flex gap-2 min-w-0 min-h-0">
            <div class="flex flex-col gap-1 shrink-0 w-32 sm:w-40 overflow-y-auto scrollbar-none">
              ${tabs
                .map(
                  ([id, ic, lbl]) => `
                <button data-tab="${id}" class="inv-tab text-left px-2 py-1.5 text-[11px] font-black flex items-center gap-1.5 ${
                    id === this.activeTab ? 'inv-slot-active' : 'inv-slot'
                  }">
                  <span>${ic}</span><span class="truncate">${lbl}</span>
                </button>`
                )
                .join('')}
            </div>

            <div class="flex-1 bg-[#cbb283] border-2 border-[#5c4028] p-2 overflow-y-auto">
              ${this.buildGridHtml()}
            </div>
          </div>

          <!-- RIGHT HALF: ARMADURA + MOCHILA -->
          <div class="flex-1 bg-[#cbb283] border-2 border-[#5c4028] p-2.5 flex flex-col justify-between min-w-[195px] overflow-y-auto">
            <div class="text-center font-black text-xs sm:text-sm border-b-2 border-[#8a734a] pb-1">
              🛡️ ARMADURA
              ${antiRad ? '<div class="text-[10px] text-emerald-900">☢️ Traje Plomo Anti-Radiación</div>' : ''}
            </div>

            <div class="flex items-center justify-around gap-2 my-2">
              <div class="flex flex-col items-center bg-[#9e865a] border-2 border-[#5c4028] px-3.5 py-2.5">
                <div class="w-10 h-10 bg-[#fde68a] border-2 border-[#2b1d12] relative flex items-center justify-center">
                  ${armor.casco !== 'none' ? `<div class="absolute top-0 left-0 right-0 h-4 border-b-2 border-black/40" style="background:${ARMOR_TIERS[armor.casco].color}"></div>` : ''}
                  <div class="flex gap-2 mt-1"><div class="w-1.5 h-1.5 bg-slate-900"></div><div class="w-1.5 h-1.5 bg-slate-900"></div></div>
                </div>
                <div class="flex items-start">
                  <div class="w-3 h-11 bg-[#fde68a] border-2 border-[#2b1d12]"></div>
                  <div class="w-10 h-12 border-2 border-[#2b1d12]" style="background:${armor.pechera !== 'none' ? ARMOR_TIERS[armor.pechera].color : '#0284c7'}"></div>
                  <div class="w-3 h-11 bg-[#fde68a] border-2 border-[#2b1d12]"></div>
                </div>
                <div class="flex gap-0.5">
                  ${[0, 1]
                    .map(
                      () => `
                    <div class="w-4.5 h-10 border-2 border-[#2b1d12] flex flex-col justify-end" style="background:${
                      armor.pantalon !== 'none' ? ARMOR_TIERS[armor.pantalon].color : '#1e3a8a'
                    }">
                      ${armor.botas !== 'none' ? `<div class="h-3 border-t-2 border-black/40" style="background:${ARMOR_TIERS[armor.botas].color}"></div>` : ''}
                    </div>`
                    )
                    .join('')}
                </div>
              </div>

              <div class="flex flex-col gap-1.5 flex-1 max-w-[130px]">
                ${(
                  [
                    ['casco', '🪖 Casco'],
                    ['pechera', '🦺 Pechera'],
                    ['pantalon', '👖 Pantalón'],
                    ['botas', '🥾 Botas'],
                  ] as Array<[ArmorSlot, string]>
                )
                  .map(
                    ([slot, label]) => `
                  <button data-armor-slot="${slot}" class="armor-btn inv-slot px-2 py-1.5 text-left text-[11px] font-bold flex items-center justify-between">
                    <span>${label}</span>
                    <span class="px-1.5 py-0.5 text-[10px] border border-black/40" style="background:${ARMOR_TIERS[armor[slot]].color};color:${
                      armor[slot] === 'oro' || armor[slot] === 'hierro' ? '#0f172a' : '#fff'
                    }">${ARMOR_TIERS[armor[slot]].name}</span>
                  </button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="text-[10px] text-center font-bold text-[#4a3420]">
              Equipa 2+ piezas de <b>Plomo ☢️</b> o entra a un Refugio cerrado para bloquear la Radiación.
            </div>
          </div>
        </div>
      </div>
    `;

    this.bindEvents();
  }

  private blockGrid(ids: BlockId[]): string {
    return `
      <div class="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
        ${ids
          .map((bId) => {
            const meta = BLOCK_CATALOG[bId];
            const preview = this.engine.atlas.tilePreviews.get(bId);
            return `
              <button data-kind="block" data-id="${bId}" class="inv-item inv-slot p-1.5 flex flex-col items-center hover:bg-[#f5d784]">
                <img src="${preview}" class="w-8 h-8" style="image-rendering:pixelated" alt="${meta.name}" />
                <span class="text-[10px] font-bold mt-1 truncate w-full text-center">${meta.name}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    `;
  }

  private buildGridHtml(): string {
    if (this.activeTab === 'basicos') {
      return `
        <div class="mb-2">
          <div class="text-[11px] font-black mb-1">🛠️ HERRAMIENTAS</div>
          <div class="grid grid-cols-4 gap-1.5">
            ${TOOLS_CATALOG.map(
              (t) => `
              <button data-kind="tool" data-id="${t.id}" class="inv-item inv-slot p-1.5 flex flex-col items-center text-center hover:bg-[#f5d784]">
                <span class="text-xl">${t.icon}</span>
                <span class="text-[10px] font-black truncate w-full">${t.name}</span>
              </button>`
            ).join('')}
          </div>
        </div>
        <div class="text-[11px] font-black mb-1">🎨 HORMIGÓN DE COLORES (16)</div>
        <div class="mb-2.5">${this.blockGrid(CONCRETE_BLOCKS)}</div>
        <div class="text-[11px] font-black mb-1">🧱 BLOQUES REALISTAS 34×34</div>
        ${this.blockGrid(BASIC_BLOCKS)}
      `;
    }

    if (this.activeTab === 'cultivos') {
      return `
        <div class="text-[11px] font-black mb-1">🌱 SEMILLAS Y ÁRBOL DE MANZANA</div>
        <div class="grid grid-cols-3 gap-1.5 mb-3">
          ${CROP_SEEDS.map(
            (s) => `
            <button data-kind="tool" data-id="${s.id}" class="inv-item inv-slot p-2 flex flex-col items-center text-center hover:bg-[#f5d784]">
              <span class="text-2xl">${s.icon}</span>
              <span class="text-[10px] font-black mt-0.5">${s.name}</span>
              <span class="text-[9px] text-[#4a3420] leading-tight">${s.hint}</span>
            </button>`
          ).join('')}
        </div>
        <div class="text-[11px] font-black mb-1">🍎 COSECHAS Y ALIMENTOS</div>
        <div class="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
          ${FOOD_ITEMS.map(
            (f) => `
            <button data-kind="tool" data-id="${f.id}" class="inv-item inv-slot p-1.5 flex flex-col items-center text-center hover:bg-[#f5d784]">
              <span class="text-xl">${f.icon}</span>
              <span class="text-[10px] font-black">${f.name}</span>
            </button>`
          ).join('')}
        </div>
      `;
    }

    if (this.activeTab === 'minerales') {
      return `
        <div class="text-[11px] font-black mb-1.5">💎 LOS 7 MINERALES (MENA Y BLOQUE)</div>
        ${this.blockGrid(MINERAL_BLOCKS)}
      `;
    }

    if (this.activeTab === 'cubos') {
      return `
        <div class="text-[11px] font-black mb-1.5">🪣 LOS 8 LÍQUIDOS EN CUBOS (+ CUBO VACÍO)</div>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          ${BUCKET_ITEMS.map(
            (b) => `
            <button data-kind="tool" data-id="${b.id}" class="inv-item inv-slot p-2 flex flex-col items-center text-center hover:bg-[#f5d784]">
              <span class="text-2xl">${b.icon}</span>
              <span class="text-[11px] font-black mt-0.5">${b.name}</span>
              <span class="text-[9px] text-[#4a3420] leading-tight">${b.hint}</span>
            </button>`
          ).join('')}
        </div>
      `;
    }

    if (this.activeTab === 'armas') {
      const shotguns = Object.values(SHOTGUN_CATALOG);
      return `
        <div class="text-[11px] font-black mb-1">🔫 VARIANTES DE ESCOPETAS</div>
        <div class="grid grid-cols-2 gap-1.5 mb-3">
          ${shotguns
            .map(
              (s) => `
            <button data-kind="tool" data-id="${s.id}" class="inv-item inv-slot p-2 flex items-center gap-2 text-left hover:bg-[#f5d784]">
              <span class="text-2xl">${s.icon}</span>
              <div class="min-w-0">
                <div class="text-[11px] font-black truncate">${s.name}</div>
                <div class="text-[9px] text-[#4a3420] leading-tight">${s.hint}</div>
              </div>
            </button>`
            )
            .join('')}
        </div>

        <div class="text-[11px] font-black mb-1">☢️ DETONADOR REMOTO Y FÍSICA NUCLEAR EN 3 ANILLOS</div>
        <div class="grid grid-cols-2 gap-1.5">
          <button data-kind="tool" data-id="detonador_nuclear" class="inv-item inv-slot-active p-2 flex items-center gap-2 text-left">
            <span class="text-2xl">📟</span>
            <div class="min-w-0">
              <div class="text-[11px] font-black">Detonador Nuclear</div>
              <div class="text-[9px] text-[#4a3420] leading-tight">Obligatorio para activar las Bombas Nucleares colocadas</div>
            </div>
          </button>
          ${NUKE_LIST.map(
            (n) => `
            <button data-kind="nuke" data-id="${n.id}" class="inv-item inv-slot p-2 flex items-center gap-2 text-left hover:bg-[#f5d784]">
              <span class="text-2xl">${n.icon}</span>
              <div class="min-w-0">
                <div class="text-[11px] font-black truncate">${n.name}</div>
                <div class="text-[9px] text-[#4a3420] leading-tight">${n.hint}</div>
              </div>
            </button>`
          ).join('')}
        </div>
      `;
    }

    if (this.activeTab === 'muebles') {
      return `
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          ${FURNITURE_LIST.map(
            (f) => `
            <button data-kind="furniture" data-id="${f.id}" class="inv-item inv-slot p-2 flex flex-col items-center text-center hover:bg-[#f5d784]">
              <span class="text-2xl">${f.icon}</span>
              <span class="text-[11px] font-black mt-0.5">${f.name}</span>
              <span class="text-[9px] text-[#4a3420] leading-tight">${f.hint}</span>
            </button>`
          ).join('')}
        </div>
      `;
    }

    if (this.activeTab === 'vehiculos') {
      return `
        <div class="grid grid-cols-2 gap-2">
          ${VEHICLE_LIST.map(
            (v) => `
            <button data-kind="vehicle" data-id="${v.id}" class="inv-item inv-slot p-2.5 flex flex-col items-center text-center hover:bg-[#f5d784]">
              <span class="text-3xl">${v.icon}</span>
              <span class="text-xs font-black mt-1">${v.name}</span>
              <span class="text-[10px] text-[#4a3420] leading-tight">${v.hint}</span>
            </button>`
          ).join('')}
        </div>
      `;
    }

    if (this.activeTab === 'edificios') {
      return `
        <div class="grid grid-cols-2 gap-1.5">
          ${STRUCTURE_LIST.map(
            (s) => `
            <button data-kind="structure" data-id="${s.id}" class="inv-item inv-slot p-2 flex items-center gap-2 text-left hover:bg-[#f5d784]">
              <span class="text-2xl shrink-0">${s.icon}</span>
              <div class="min-w-0">
                <div class="text-[11px] font-black truncate">${s.name}</div>
                <div class="text-[9px] text-[#4a3420] leading-tight">${s.hint}</div>
              </div>
            </button>`
          ).join('')}
        </div>
      `;
    }

    if (this.activeTab === 'seres') {
      return `
        <div class="text-[11px] font-black mb-1">🪖 PERSONAS Y FACCIONES (ALDEANOS, MILITARES, ARTILLEROS, SAQUEADORES)</div>
        <div class="grid grid-cols-2 gap-1.5 mb-3">
          ${NPC_LIST.map(
            (n) => `
            <button data-kind="npc" data-id="${n.id}" class="inv-item inv-slot p-2 flex items-center gap-2 text-left hover:bg-[#f5d784]">
              <div class="w-8 h-8 rounded-full border-2 border-[#2b1d12] flex items-center justify-center text-base shrink-0" style="background:${n.badgeColor}">
                ${n.icon}
              </div>
              <div class="min-w-0">
                <div class="text-[11px] font-black truncate">${n.name}</div>
                <div class="text-[9px] text-[#4a3420] leading-tight">${n.hint}</div>
              </div>
            </button>`
          ).join('')}
        </div>

        <div class="text-[11px] font-black mb-1">🐄 TODOS LOS ANIMALES CLÁSICOS (7)</div>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          ${ANIMAL_LIST.map(
            (a) => `
            <button data-kind="animal" data-id="${a.id}" class="inv-item inv-slot p-2 flex flex-col items-center text-center hover:bg-[#f5d784]">
              <span class="text-2xl">${a.icon}</span>
              <span class="text-[11px] font-black">${a.name}</span>
              <span class="text-[9px] text-[#4a3420] leading-tight">${a.hint}</span>
            </button>`
          ).join('')}
        </div>
      `;
    }

    if (this.activeTab === 'crafteo_basico' || this.activeTab === 'crafteo_avanzado') {
      const tier = this.activeTab === 'crafteo_basico' ? 'basico' : 'avanzado';
      const list = CRAFTING_RECIPES.filter((r) => r.tier === tier);
      return `
        <div class="text-[11px] font-black mb-1.5">
          ${tier === 'basico' ? '🔨 CRAFTEO BÁSICO' : '🛠️ CRAFTEO AVANZADO (INGENIERÍA Y ARMERÍA)'}
        </div>
        <div class="space-y-1.5">
          ${list
            .map((r) => {
              const ok = this.engine.canCraft(r);
              return `
                <div class="inv-slot p-2 flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="text-2xl shrink-0">${r.icon}</span>
                    <div class="min-w-0">
                      <div class="text-xs font-black truncate">${r.name}</div>
                      <div class="text-[10px] text-[#4a3420]">${r.ingredients.map((i) => `${i.count}× ${i.label}`).join(' + ')}</div>
                    </div>
                  </div>
                  <button data-craft="${r.id}" class="craft-btn px-3 py-1.5 font-black text-xs border-2 border-[#2b1d12] shrink-0 ${
                    ok ? 'bg-emerald-600 text-white' : 'bg-stone-400 text-stone-700'
                  }">
                    Fabricar
                  </button>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }

    // Creador de Bloques 34x34 (capacity = MAX_CUSTOM_BLOCKS = 20!)
    return `
      <div class="space-y-3">
        <div class="flex items-center justify-between text-xs font-black">
          <span>Bloques creados: ${this.engine.customBlocks.length} / ${MAX_CUSTOM_BLOCKS}</span>
        </div>
        <button id="btn-open-designer" class="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm border-2 border-[#2b1d12] shadow">
          🎨 Creador de Bloques (Lienzo 34×34 • Máx ${MAX_CUSTOM_BLOCKS})
        </button>
        ${
          this.engine.customBlocks.length === 0
            ? `<div class="text-xs font-bold text-center text-[#4a3420] py-6">Dibuja hasta ${MAX_CUSTOM_BLOCKS} bloques propios en 34×34 y constrúyelos en 3D.</div>`
            : `<div class="grid grid-cols-4 sm:grid-cols-5 gap-2">
                ${this.engine.customBlocks
                  .map(
                    (cb) => `
                  <button data-kind="block" data-id="${cb.blockId}" class="inv-item inv-slot p-2 flex flex-col items-center hover:bg-[#f5d784]">
                    <img src="${this.engine.atlas.tilePreviews.get(cb.blockId)}" class="w-10 h-10 border border-black/40" style="image-rendering:pixelated" alt="${cb.name}" />
                    <span class="text-[10px] font-black mt-1 truncate w-full text-center">${cb.name}</span>
                  </button>`
                  )
                  .join('')}
              </div>`
        }
      </div>
    `;
  }

  private bindEvents() {
    this.overlay.querySelector('#inv-close')?.addEventListener('click', () => {
      sfx.playButton();
      this.close();
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('.inv-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playButton();
        this.activeTab = btn.dataset.tab as InventoryTab;
        this.render();
      });
    });

    this.overlay.querySelector('#btn-open-designer')?.addEventListener('click', () => {
      sfx.playButton();
      this.showDesigner = true;
      const nextNum = Math.min(MAX_CUSTOM_BLOCKS, this.engine.customBlocks.length + 1);
      this.blockName = `Mi Bloque ${nextNum}`;
      this.render();
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('.craft-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = CRAFTING_RECIPES.find((r) => r.id === btn.dataset.craft);
        if (rec && this.engine.craftRecipe(rec)) {
          this.render();
        }
      });
    });

    const tiers: ArmorTier[] = ['none', 'cuero', 'hierro', 'oro', 'diamante', 'plomo'];
    this.overlay.querySelectorAll<HTMLButtonElement>('.armor-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playButton();
        const slot = btn.dataset.armorSlot as ArmorSlot;
        const next = tiers[(tiers.indexOf(this.engine.armor[slot]) + 1) % tiers.length];
        this.engine.setArmorPiece(slot, next);
        this.render();
      });
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('.inv-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playButton();
        const kind = btn.dataset.kind as HotbarItem['kind'];
        const id = btn.dataset.id!;
        let item: HotbarItem;

        if (kind === 'block') {
          const bId = Number(id) as BlockId;
          item = { kind: 'block', id, name: BLOCK_CATALOG[bId].name, icon: '🧱', blockId: bId };
        } else if (kind === 'tool') {
          const allTools = [
            ...TOOLS_CATALOG,
            ...BUCKET_ITEMS,
            ...CROP_SEEDS,
            ...FOOD_ITEMS,
            ...Object.values(SHOTGUN_CATALOG),
          ];
          const found = allTools.find((x) => x.id === id) || { name: id, icon: '🔧' };
          item = { kind: 'tool', id, name: found.name, icon: found.icon };
        } else if (kind === 'furniture') {
          const f = FURNITURE_LIST.find((x) => x.id === id)!;
          item = { kind: 'furniture', id, name: f.name, icon: f.icon };
        } else if (kind === 'vehicle') {
          const v = VEHICLE_LIST.find((x) => x.id === id)!;
          item = { kind: 'vehicle', id, name: v.name, icon: v.icon };
        } else if (kind === 'nuke') {
          const n = NUKE_LIST.find((x) => x.id === id)!;
          item = { kind: 'nuke', id, name: n.name, icon: n.icon };
        } else if (kind === 'structure') {
          const s = STRUCTURE_LIST.find((x) => x.id === id)!;
          item = { kind: 'structure', id, name: s.name, icon: s.icon };
        } else if (kind === 'animal') {
          const a = ANIMAL_LIST.find((x) => x.id === id)!;
          item = { kind: 'animal', id, name: a.name, icon: a.icon };
        } else {
          const npc = NPC_LIST.find((x) => x.id === id)!;
          item = { kind: 'npc', id, name: npc.name, icon: npc.icon };
        }

        if (id in SHOTGUN_CATALOG) {
          const sg = SHOTGUN_CATALOG[id as ShotgunId];
          item = { kind: 'tool', id, name: sg.name, icon: sg.icon };
        }

        this.engine.equipItemToActiveSlot(item);
        this.close();
      });
    });
  }

  /**
   * 34x34 Block Creator UI & Logic (same interface, tools & 20-block capacity)
   */
  private renderBlockDesigner() {
    const canvasSize = DESIGNER_GRID * DESIGNER_CELL_PX;
    this.overlay.innerHTML = `
      <div class="inv-panel w-full max-w-2xl max-h-[94vh] flex flex-col p-3 overflow-y-auto">
        <div class="flex items-center justify-between pb-2 border-b-2 border-[#8a734a]">
          <span class="font-black text-sm sm:text-base">🎨 CREADOR DE BLOQUES 3D (34×34 • ${this.engine.customBlocks.length}/${MAX_CUSTOM_BLOCKS})</span>
          <button id="des-back" class="inv-slot px-3 py-1 font-black text-xs">← Volver</button>
        </div>

        <div class="flex flex-col sm:flex-row gap-3 pt-3 items-center sm:items-start justify-center">
          <canvas id="des-canvas" width="${canvasSize}" height="${canvasSize}" class="border-4 border-[#2b1d12] bg-white touch-none cursor-crosshair shrink-0" style="width:240px;height:240px;image-rendering:pixelated"></canvas>

          <div class="flex-1 flex flex-col gap-2.5 w-full">
            <input id="des-name" type="text" maxlength="18" value="${this.blockName}" class="w-full px-2.5 py-1.5 bg-[#f5ebd6] border-2 border-[#5c4028] font-bold text-xs text-[#2b1d12]" placeholder="Nombre de tu bloque..." />

            <div class="grid grid-cols-3 gap-1.5">
              <button data-tool="pencil" class="des-tool py-1.5 text-xs font-black ${this.tool === 'pencil' ? 'inv-slot-active' : 'inv-slot'}">✏️ Lápiz</button>
              <button data-tool="eraser" class="des-tool py-1.5 text-xs font-black ${this.tool === 'eraser' ? 'inv-slot-active' : 'inv-slot'}">🧽 Borrar</button>
              <button data-tool="fill" class="des-tool py-1.5 text-xs font-black ${this.tool === 'fill' ? 'inv-slot-active' : 'inv-slot'}">🪣 Bote</button>
            </div>

            <div class="grid grid-cols-8 gap-1">
              ${DESIGNER_PALETTE.map(
                (col) => `
                <button data-col="${col}" class="des-color w-7 h-7 border-2 ${
                  col === this.selectedColor ? 'border-black scale-110 ring-2 ring-amber-400' : 'border-[#5c4028]'
                }" style="background:${col}"></button>`
              ).join('')}
            </div>

            <button id="des-save" class="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm border-2 border-[#2b1d12] mt-1">
              💾 Guardar Bloque 3D y Equipar
            </button>
          </div>
        </div>
      </div>
    `;

    const canvas = this.overlay.querySelector<HTMLCanvasElement>('#des-canvas')!;
    const ctx = canvas.getContext('2d')!;

    const redraw = () => {
      const total = DESIGNER_GRID * DESIGNER_GRID;
      for (let i = 0; i < total; i++) {
        ctx.fillStyle = this.pixels[i] || '#38bdf8';
        ctx.fillRect((i % DESIGNER_GRID) * DESIGNER_CELL_PX, Math.floor(i / DESIGNER_GRID) * DESIGNER_CELL_PX, DESIGNER_CELL_PX, DESIGNER_CELL_PX);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.1)';
      ctx.lineWidth = 1;
      for (let g = 0; g <= DESIGNER_GRID; g++) {
        ctx.beginPath();
        ctx.moveTo(g * DESIGNER_CELL_PX, 0);
        ctx.lineTo(g * DESIGNER_CELL_PX, canvasSize);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, g * DESIGNER_CELL_PX);
        ctx.lineTo(canvasSize, g * DESIGNER_CELL_PX);
        ctx.stroke();
      }
    };
    redraw();

    const applyAt = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const px = Math.floor(((clientX - rect.left) / rect.width) * DESIGNER_GRID);
      const py = Math.floor(((clientY - rect.top) / rect.height) * DESIGNER_GRID);
      if (px < 0 || px >= DESIGNER_GRID || py < 0 || py >= DESIGNER_GRID) return;
      const idx = py * DESIGNER_GRID + px;
      const paintCol = this.tool === 'eraser' ? '#ffffff' : this.selectedColor;
      if (this.tool === 'fill') {
        const target = this.pixels[idx];
        if (target === paintCol) return;
        const stack = [[px, py]];
        while (stack.length) {
          const [cx, cy] = stack.pop()!;
          const ci = cy * DESIGNER_GRID + cx;
          if (cx < 0 || cx >= DESIGNER_GRID || cy < 0 || cy >= DESIGNER_GRID || this.pixels[ci] !== target) continue;
          this.pixels[ci] = paintCol;
          stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
        }
      } else {
        this.pixels[idx] = paintCol;
      }
      redraw();
    };

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.isPainting = true;
      applyAt(e.clientX, e.clientY);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.isPainting || this.tool === 'fill') return;
      e.preventDefault();
      applyAt(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', () => (this.isPainting = false));

    this.overlay.querySelector('#des-back')?.addEventListener('click', () => {
      sfx.playButton();
      this.showDesigner = false;
      this.render();
    });
    this.overlay.querySelector<HTMLInputElement>('#des-name')?.addEventListener('input', (e) => {
      this.blockName = (e.currentTarget as HTMLInputElement).value;
    });
    this.overlay.querySelectorAll<HTMLButtonElement>('.des-tool').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playButton();
        this.tool = btn.dataset.tool as 'pencil' | 'eraser' | 'fill';
        this.renderBlockDesigner();
      });
    });
    this.overlay.querySelectorAll<HTMLButtonElement>('.des-color').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playButton();
        this.selectedColor = btn.dataset.col!;
        if (this.tool === 'eraser') this.tool = 'pencil';
        this.renderBlockDesigner();
      });
    });
    this.overlay.querySelector('#des-save')?.addEventListener('click', () => {
      sfx.playDrink();
      this.engine.saveCustomBlock(this.blockName, this.pixels);
      this.showDesigner = false;
      this.close();
    });
  }
}
