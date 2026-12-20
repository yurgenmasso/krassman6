import { ArmorSlot, ArmorTier, BlockId, HotbarItem, InventoryTab, ShotgunId } from '../types';
import { FULL_TITLE, MAX_CUSTOM_BLOCKS, MAX_STACK_SIZE } from '../config/version';
import {
  ARMOR_TIERS,
  BASIC_BLOCKS,
  BLOCK_CATALOG,
  BUCKET_ITEMS,
  CONCRETE_BLOCKS,
  CROP_SEEDS,
  DYE_ITEMS,
  FLOWER_BLOCKS,
  FOOD_ITEMS,
  MINERAL_BLOCKS,
  SHOTGUN_CATALOG,
  TOOLS_CATALOG,
  VEHICLE_PART_BLOCKS,
} from '../data/catalog';
import { CRAFTING_RECIPES } from '../data/crafting';
import { FURNITURE_LIST } from '../mods/furniture';
import { VEHICLE_LIST } from '../mods/vehicles';
import { NUKE_LIST } from '../mods/nukes';
import { STRUCTURE_LIST } from '../world/structures';
import { NPC_LIST } from '../mods/npcs';
import { ANIMAL_LIST } from '../mods/animals';
import { KrassmanEngine } from '../engine/gameEngine';
import { getItemIconUrl, getTabIconUrl } from './itemIcons';
import { sfx } from '../audio/sfx';

const DESIGNER_PALETTE = [
  '#ffffff', '#cbd5e1', '#475569', '#0f172a',
  '#ef4444', '#f97316', '#facc15', '#84cc16',
  '#22c55e', '#14b8a6', '#38bdf8', '#2563eb',
  '#8b5cf6', '#ec4899', '#92400e', '#fde68a',
];

const DESIGNER_GRID = 34;
const DESIGNER_CELL_PX = 8;

interface GridEntry {
  kind: HotbarItem['kind'];
  id: string;
  name: string;
  icon: string;
  blockId?: BlockId;
  count?: number;
}

/**
 * Redesigned Krassman 2.3.0 Inventory Modal:
 * - Left vertical column with EXACTLY 7 icon+label tabs:
 *   1. Muebles (🛏️), 2. Bloques (🟩), 3. Bombas (☢️), 4. Armas (🔫),
 *   5. Edificios (🏢), 6. Creador (🎨), 7. Inventario (🧰)
 * - Active tab clearly highlighted with a THICK RED BORDER around its icon box!
 * - Right side: clean scrollable 9-column × 5-row item grid + separated bottom 9-slot Hotbar!
 * - Stacks capped at MAX_STACK_SIZE = 64!
 * - Dedicated Crafting Table mode when opened via Mesa de Crafteo / Mesa Ingeniería.
 */
export class InventoryModal {
  private overlay: HTMLDivElement;
  private activeTab: InventoryTab = 'bloques';
  private showDesigner = false;
  private craftingMode = false;

  // 34x34 Block Creator state (preserved 100%)
  private pixels: string[] = Array(DESIGNER_GRID * DESIGNER_GRID).fill('#38bdf8');
  private selectedColor = '#ef4444';
  private tool: 'pencil' | 'eraser' | 'fill' = 'pencil';
  private blockName = 'Mi Bloque 1';
  private isPainting = false;

  constructor(private uiRoot: HTMLElement, private engine: KrassmanEngine) {
    this.overlay = document.createElement('div');
    this.overlay.className =
      'fixed inset-0 z-40 hidden items-center justify-center bg-black/75 p-2 sm:p-3 pointer-events-auto';
    this.uiRoot.appendChild(this.overlay);
  }

  public isOpen(): boolean {
    return !this.overlay.classList.contains('hidden');
  }

  public open(initialTab?: InventoryTab) {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    this.engine.paused = true;
    this.showDesigner = false;
    if (initialTab === 'crafteo_basico' || initialTab === 'crafteo_avanzado') {
      this.craftingMode = true;
      this.activeTab = initialTab;
    } else {
      this.craftingMode = false;
      if (initialTab) {
        this.activeTab = initialTab;
      } else if (this.engine.settings.mode === 'supervivencia') {
        this.activeTab = 'inventario';
      } else if (this.activeTab === 'crafteo_basico' || this.activeTab === 'crafteo_avanzado') {
        this.activeTab = 'bloques';
      }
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

  private getTabEntries(tab: InventoryTab): GridEntry[] {
    const isSurvival = this.engine.settings.mode === 'supervivencia';
    if (isSurvival && tab !== 'inventario' && tab !== 'creador') {
      return [];
    }

    if (tab === 'muebles') {
      return FURNITURE_LIST.map((f) => ({ kind: 'furniture', id: f.id, name: f.name, icon: f.icon }));
    }

    if (tab === 'bloques') {
      const blocks: GridEntry[] = [
        ...BASIC_BLOCKS,
        ...VEHICLE_PART_BLOCKS,
        ...FLOWER_BLOCKS,
        ...CONCRETE_BLOCKS,
        ...MINERAL_BLOCKS,
      ].map((bId) => ({
        kind: 'block',
        id: String(bId),
        name: BLOCK_CATALOG[bId].name,
        icon: String(bId),
        blockId: bId,
      }));
      const dyes: GridEntry[] = DYE_ITEMS.map((d) => ({
        kind: 'tool',
        id: d.id,
        name: d.name,
        icon: d.id,
      }));
      const buckets: GridEntry[] = BUCKET_ITEMS.map((b) => ({
        kind: 'tool',
        id: b.id,
        name: b.name,
        icon: b.id,
      }));
      const cropsAndFood: GridEntry[] = [
        ...CROP_SEEDS.map((s) => ({ kind: 'tool' as const, id: s.id, name: s.name, icon: s.id })),
        ...FOOD_ITEMS.map((f) => ({ kind: 'tool' as const, id: f.id, name: f.name, icon: f.id })),
      ];
      return [...blocks, ...dyes, ...buckets, ...cropsAndFood];
    }

    if (tab === 'bombas') {
      return [
        { kind: 'tool', id: 'detonador_nuclear', name: 'Detonador Nuclear', icon: 'detonador_nuclear' },
        ...NUKE_LIST.map((n) => ({ kind: 'nuke' as const, id: n.id, name: n.name, icon: n.id })),
      ];
    }

    if (tab === 'armas') {
      return [
        ...Object.values(SHOTGUN_CATALOG).map((s) => ({
          kind: 'tool' as const,
          id: s.id,
          name: s.name,
          icon: s.id,
        })),
        ...TOOLS_CATALOG.filter((t) => t.id !== 'detonador_nuclear').map((t) => ({
          kind: 'tool' as const,
          id: t.id,
          name: t.name,
          icon: t.id,
        })),
        ...VEHICLE_PART_BLOCKS.map((bId) => ({
          kind: 'block' as const,
          id: String(bId),
          name: BLOCK_CATALOG[bId].name,
          icon: String(bId),
          blockId: bId,
        })),
        ...VEHICLE_LIST.map((v) => ({ kind: 'vehicle' as const, id: v.id, name: v.name, icon: v.id })),
        ...NPC_LIST.map((n) => ({ kind: 'npc' as const, id: n.id, name: n.name, icon: n.id })),
        ...ANIMAL_LIST.map((a) => ({ kind: 'animal' as const, id: a.id, name: a.name, icon: a.id })),
      ];
    }

    if (tab === 'edificios') {
      return STRUCTURE_LIST.map((s) => ({ kind: 'structure', id: s.id, name: s.name, icon: s.icon }));
    }

    return [];
  }

  private renderEntryIcon(entry: { kind: HotbarItem['kind']; id: string; blockId?: BlockId; name: string }, size = 'w-7 h-7'): string {
    const src = getItemIconUrl(this.engine.atlas, entry);
    return `<img src="${src}" class="${size}" style="image-rendering:pixelated" alt="${entry.name}" />`;
  }

  private render() {
    if (this.showDesigner) {
      this.renderBlockDesigner();
      return;
    }

    if (this.craftingMode) {
      this.renderCraftingTableModal();
      return;
    }

    const isSurvival = this.engine.settings.mode === 'supervivencia';

    // Exact 7 vertical left tabs with Canvas pixel-art thumbnails (ZERO emojis!)
    const tabList: Array<{ id: InventoryTab; label: string }> = [
      { id: 'muebles', label: 'Muebles' },
      { id: 'bloques', label: 'Bloques' },
      { id: 'bombas', label: 'Bombas' },
      { id: 'armas', label: 'Armas' },
      { id: 'edificios', label: 'Edificios' },
      { id: 'creador', label: 'Creador' },
      { id: 'inventario', label: 'Inventario' },
    ];
    const tabs = tabList.map((t) => ({
      ...t,
      iconHtml: `<img src="${getTabIconUrl(this.engine.atlas, t.id)}" class="w-6 h-6" style="image-rendering:pixelated" alt="${t.label}" />`,
    }));

    this.overlay.innerHTML = `
      <div class="inv-panel w-full max-w-5xl h-[93vh] max-h-[580px] flex flex-col p-2 sm:p-3">
        <!-- HEADER -->
        <div class="flex items-center justify-between pb-1.5 border-b-2 border-[#8a734a] shrink-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-black text-xs sm:text-sm">${FULL_TITLE}</span>
            <span class="text-[10px] bg-[#b89f72] px-2 py-0.5 border border-[#5c4028] font-bold">
              Ranura #${this.engine.activeSlot + 1} • Stack máx. ${MAX_STACK_SIZE} • ${isSurvival ? 'Supervivencia' : 'Creativo'}
            </span>
          </div>
          <button id="inv-close" class="inv-slot px-3 py-1 font-black text-xs hover:bg-[#f5d784]">CERRAR</button>
        </div>

        <!-- BODY: LEFT 7 VERTICAL TABS + RIGHT 9x5 GRID & SEPARATED 9-SLOT HOTBAR -->
        <div class="flex-1 flex gap-2 pt-2 min-h-0 overflow-hidden">
          <!-- LEFT COLUMN: 7 TABS WITH THICK RED BORDER ON ACTIVE TAB -->
          <div class="flex flex-col gap-1 shrink-0 w-24 sm:w-32 overflow-y-auto scrollbar-none pr-0.5">
            ${tabs
              .map((t) => {
                const active = t.id === this.activeTab;
                return `
                  <button data-tab="${t.id}" class="inv-tab flex items-center gap-1.5 px-1.5 py-1.5 text-left transition ${
                    active
                      ? 'bg-[#f5ebd6] border-4 border-red-600 ring-2 ring-red-400 shadow-md'
                      : 'inv-slot hover:bg-[#f0dba8]'
                  }">
                    <div class="w-7 h-7 flex items-center justify-center shrink-0 bg-[#cbb283] border ${
                      active ? 'border-red-600' : 'border-[#5c4028]'
                    }">
                      ${t.iconHtml}
                    </div>
                    <span class="text-[10px] sm:text-[11px] font-black truncate ${active ? 'text-red-800' : 'text-[#2b1d12]'}">${t.label}</span>
                  </button>
                `;
              })
              .join('')}
          </div>

          <!-- RIGHT AREA: 9x5 SCROLLABLE GRID + SEPARATED BOTTOM 9-SLOT HOTBAR -->
          <div class="flex-1 flex flex-col gap-2 min-w-0 min-h-0">
            <div class="flex-1 bg-[#cbb283] border-2 border-[#5c4028] p-1.5 overflow-y-auto min-h-0">
              ${this.buildRightAreaHtml()}
            </div>

            <!-- SEPARATED BOTTOM 9-SLOT HOTBAR ROW -->
            <div class="bg-[#b89f72] border-2 border-[#5c4028] p-1.5 shrink-0">
              <div class="text-[9px] font-black text-[#2b1d12] mb-1 flex justify-between">
                <span>BARRA RÁPIDA (9 CASILLAS — toca una ranura para seleccionarla)</span>
                <span>Ranura activa: #${this.engine.activeSlot + 1}</span>
              </div>
              <div class="grid grid-cols-9 gap-1">
                ${this.engine.hotbar
                  .map((item, idx) => {
                    const sel = idx === this.engine.activeSlot;
                    const count = item
                      ? this.engine.settings.mode === 'supervivencia'
                        ? Math.min(MAX_STACK_SIZE, this.engine.bag[`${item.kind}:${item.id}`] || item.count || 1)
                        : item.count || 0
                      : 0;
                    return `
                      <button data-hb-select="${idx}" title="${item ? item.name : 'Vacío'}" class="hb-sel-btn h-10 sm:h-11 flex items-center justify-center relative ${
                        sel
                          ? 'bg-[#fef08a] border-3 border-red-600'
                          : 'inv-slot hover:bg-[#f0dba8]'
                      }">
                        ${item ? this.renderEntryIcon(item, 'w-6 h-6') : `<span class="text-[9px] opacity-40 font-bold">${idx + 1}</span>`}
                        ${
                          count > 1
                            ? `<span class="absolute bottom-0 right-0.5 text-[9px] font-black text-[#2b1d12] bg-[#f5ebd6]/90 px-0.5 rounded">${count}</span>`
                            : ''
                        }
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.bindEvents();
  }

  private buildRightAreaHtml(): string {
    if (this.activeTab === 'creador') {
      return `
        <div class="space-y-2.5 p-1">
          <div class="flex items-center justify-between text-xs font-black">
            <span>CREADOR DE BLOQUES 34×34 (${this.engine.customBlocks.length} / ${MAX_CUSTOM_BLOCKS})</span>
          </div>
          <button id="btn-open-designer" class="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm border-2 border-[#2b1d12] shadow">
            Abrir Lienzo 34×34 (Crear / Editar Bloque)
          </button>
          <div class="grid grid-cols-5 sm:grid-cols-9 gap-1">
            ${this.engine.customBlocks
              .map(
                (cb) => `
              <button data-kind="block" data-id="${cb.blockId}" title="${cb.name}" class="inv-item inv-slot h-12 p-1 flex flex-col items-center justify-center hover:bg-[#f5d784]">
                <img src="${getItemIconUrl(this.engine.atlas, { kind: 'block', id: String(cb.blockId), blockId: cb.blockId })}" class="w-7 h-7" style="image-rendering:pixelated" alt="${cb.name}" />
                <span class="text-[8px] font-black truncate w-full text-center">${cb.name}</span>
              </button>`
              )
              .join('')}
          </div>
        </div>
      `;
    }

    if (this.activeTab === 'inventario') {
      const armor = this.engine.armor;
      const antiRad = this.engine.hasAntiRadiationArmor();
      const bagKeys = Object.entries(this.engine.bag).filter(([, qty]) => qty > 0);

      // Build 9x3 personal bag slots (max 64 per stack)
      const bagSlots: Array<{ kind: HotbarItem['kind']; id: string; name: string; icon: string; blockId?: BlockId; count: number }> = [];
      for (const [k, totalQty] of bagKeys) {
        const [kind, id] = k.split(':') as [HotbarItem['kind'], string];
        const meta = this.resolveItemMeta(kind, id);
        let rem = totalQty;
        while (rem > 0 && bagSlots.length < 27) {
          const stack = Math.min(MAX_STACK_SIZE, rem);
          bagSlots.push({ ...meta, count: stack });
          rem -= stack;
        }
      }

      return `
        <div class="flex flex-col gap-2">
          <!-- Armor Bar -->
          <div class="bg-[#b89f72] border border-[#5c4028] p-2 flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs font-black">
              ARMADURA ${antiRad ? '<span class="text-emerald-900">• Plomo Anti-Radiación</span>' : ''}
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 flex-1">
              ${(
                [
                  ['casco', 'Casco'],
                  ['pechera', 'Pechera'],
                  ['pantalon', 'Pantalón'],
                  ['botas', 'Botas'],
                ] as Array<[ArmorSlot, string]>
              )
                .map(
                  ([slot, label]) => `
                <button data-armor-slot="${slot}" class="armor-btn inv-slot px-2 py-1 text-left text-[10px] font-bold flex items-center justify-between gap-1">
                  <span>${label}</span>
                  <span class="px-1 py-0.5 text-[9px] border border-black/40" style="background:${ARMOR_TIERS[armor[slot]].color};color:${
                    armor[slot] === 'oro' || armor[slot] === 'hierro' ? '#0f172a' : '#fff'
                  }">${ARMOR_TIERS[armor[slot]].name.replace(/\s*☢️?/g, '')}</span>
                </button>`
                )
                .join('')}
            </div>
          </div>

          <div class="text-[10px] font-black text-[#2b1d12]">
            MOCHILA PERSONAL (stacks de ${MAX_STACK_SIZE} • selecciona un objeto para equiparlo en la ranura #${this.engine.activeSlot + 1})
          </div>
          <div class="grid grid-cols-9 gap-1">
            ${Array.from({ length: 27 }, (_, idx) => {
              const entry = bagSlots[idx];
              if (!entry) {
                return `<div class="inv-slot h-12 flex items-center justify-center opacity-45"></div>`;
              }
              return `
                <button data-kind="${entry.kind}" data-id="${entry.id}" title="${entry.name} (×${entry.count})" class="inv-item inv-slot h-12 p-0.5 flex flex-col items-center justify-center relative hover:bg-[#f5d784]">
                  ${this.renderEntryIcon(entry, 'w-6 h-6')}
                  <span class="text-[7px] font-black truncate w-full text-center">${entry.name}</span>
                  <span class="absolute top-0 right-0.5 text-[9px] font-black bg-[#f5ebd6]/90 px-0.5 rounded">${entry.count}</span>
                </button>
              `;
            }).join('')}
          </div>
          <div class="text-[10px] font-bold text-[#4a3420] text-center">
            Para fabricar objetos, coloca o interactúa con una <b>Mesa de Crafteo</b> en el mundo.
          </div>
        </div>
      `;
    }

    const entries = this.getTabEntries(this.activeTab);
    if (this.engine.settings.mode === 'supervivencia') {
      return `
        <div class="h-full flex flex-col items-center justify-center text-center p-4 gap-2">
          <div class="text-sm font-black">Modo Supervivencia</div>
          <div class="text-[11px] font-bold text-[#4a3420] max-w-sm">
            En Supervivencia el catálogo creativo está bloqueado. Usa la pestaña <b>Inventario</b> para ver tu mochila/armadura o interactúa con una <b>Mesa de Crafteo</b> para fabricar.
          </div>
        </div>
      `;
    }

    // Exact 9-column × 5-row minimum scrollable grid (45 visible slots min)
    const minCells = Math.max(45, Math.ceil(entries.length / 9) * 9);
    return `
      <div class="grid grid-cols-9 gap-1">
        ${Array.from({ length: minCells }, (_, idx) => {
          const entry = entries[idx];
          if (!entry) {
            return `<div class="inv-slot h-12 sm:h-13 opacity-40"></div>`;
          }
          return `
            <button data-kind="${entry.kind}" data-id="${entry.id}" title="${entry.name}" class="inv-item inv-slot h-12 sm:h-13 p-0.5 flex flex-col items-center justify-center hover:bg-[#f5d784]">
              ${this.renderEntryIcon(entry, 'w-6 h-6 sm:w-7 sm:h-7')}
              <span class="text-[7px] sm:text-[8px] font-black truncate w-full text-center mt-0.5">${entry.name}</span>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  /**
   * Dedicated Crafting Table Modal (opened when tapping a Mesa de Crafteo block or Mesa Ingeniería)
   */
  private renderCraftingTableModal() {
    const tier = this.activeTab === 'crafteo_avanzado' ? 'avanzado' : 'basico';
    const list = CRAFTING_RECIPES.filter((r) => r.tier === tier);

    this.overlay.innerHTML = `
      <div class="inv-panel w-full max-w-3xl h-[88vh] max-h-[540px] flex flex-col p-3">
        <div class="flex items-center justify-between pb-2 border-b-2 border-[#8a734a] mb-2 shrink-0">
          <div class="flex items-center gap-2">
            <img src="${getItemIconUrl(this.engine.atlas, { kind: 'block', id: String(BlockId.CraftingTable), blockId: BlockId.CraftingTable })}" class="w-6 h-6" style="image-rendering:pixelated" alt="Mesa de Crafteo" />
            <span class="font-black text-sm sm:text-base">MESA DE CRAFTEO</span>
            <button data-craft-tier="basico" class="craft-tier-btn px-2.5 py-1 text-xs font-black ${
              tier === 'basico' ? 'bg-[#f5ebd6] border-3 border-red-600 text-red-800' : 'inv-slot'
            }">Básico</button>
            <button data-craft-tier="avanzado" class="craft-tier-btn px-2.5 py-1 text-xs font-black ${
              tier === 'avanzado' ? 'bg-[#f5ebd6] border-3 border-red-600 text-red-800' : 'inv-slot'
            }">Avanzado</button>
          </div>
          <button id="inv-close" class="inv-slot px-3 py-1 font-black text-xs hover:bg-[#f5d784]">CERRAR</button>
        </div>

        <div class="flex-1 bg-[#cbb283] border-2 border-[#5c4028] p-2 overflow-y-auto space-y-1.5">
          ${list
            .map((r) => {
              const ok = this.engine.canCraft(r);
              const imgUrl = getItemIconUrl(this.engine.atlas, r.result);
              return `
                <div class="inv-slot p-2 flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <img src="${imgUrl}" class="w-8 h-8 shrink-0" style="image-rendering:pixelated" alt="${r.name}" />
                    <div class="min-w-0">
                      <div class="text-xs font-black truncate">${r.name}</div>
                      <div class="text-[10px] text-[#4a3420]">${r.ingredients.map((i) => `${i.count}× ${i.label}`).join(' + ')}</div>
                    </div>
                  </div>
                  <button data-craft="${r.id}" ${!ok ? 'disabled' : ''} class="craft-btn px-3 py-1.5 font-black text-xs border-2 border-[#2b1d12] shrink-0 ${
                    ok ? 'bg-emerald-600 text-white cursor-pointer' : 'bg-stone-400 text-stone-700 opacity-65 cursor-not-allowed'
                  }">
                    Fabricar
                  </button>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    this.overlay.querySelector('#inv-close')?.addEventListener('click', () => {
      sfx.playButton();
      this.close();
    });
    this.overlay.querySelectorAll<HTMLButtonElement>('.craft-tier-btn').forEach((b) => {
      b.addEventListener('click', () => {
        sfx.playButton();
        this.activeTab = b.dataset.craftTier === 'avanzado' ? 'crafteo_avanzado' : 'crafteo_basico';
        this.render();
      });
    });
    this.overlay.querySelectorAll<HTMLButtonElement>('.craft-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = CRAFTING_RECIPES.find((r) => r.id === btn.dataset.craft);
        if (rec && this.engine.craftRecipe(rec)) {
          this.render();
        }
      });
    });
  }

  private resolveItemMeta(kind: HotbarItem['kind'], id: string): HotbarItem {
    if (kind === 'block') {
      const bId = Number(id) as BlockId;
      return { kind: 'block', id, name: BLOCK_CATALOG[bId]?.name || id, icon: '🧱', blockId: bId };
    }
    if (kind === 'tool') {
      if (id in SHOTGUN_CATALOG) {
        const sg = SHOTGUN_CATALOG[id as ShotgunId];
        return { kind: 'tool', id, name: sg.name, icon: sg.id };
      }
      const dye = DYE_ITEMS.find((d) => d.id === id);
      if (dye) return { kind: 'tool', id, name: dye.name, icon: dye.id };
      const allTools = [...TOOLS_CATALOG, ...BUCKET_ITEMS, ...CROP_SEEDS, ...FOOD_ITEMS];
      const found = allTools.find((x) => x.id === id) || { name: id, icon: id };
      return { kind: 'tool', id, name: found.name, icon: id };
    }
    if (kind === 'furniture') {
      const f = FURNITURE_LIST.find((x) => x.id === id) || { name: id, icon: '🪑' };
      return { kind: 'furniture', id, name: f.name, icon: f.icon };
    }
    if (kind === 'vehicle') {
      const v = VEHICLE_LIST.find((x) => x.id === id) || { name: id, icon: '🚙' };
      return { kind: 'vehicle', id, name: v.name, icon: v.icon };
    }
    if (kind === 'nuke') {
      const n = NUKE_LIST.find((x) => x.id === id) || { name: id, icon: '☢️' };
      return { kind: 'nuke', id, name: n.name, icon: n.icon };
    }
    if (kind === 'structure') {
      const s = STRUCTURE_LIST.find((x) => x.id === id) || { name: id, icon: '🏢' };
      return { kind: 'structure', id, name: s.name, icon: s.icon };
    }
    if (kind === 'animal') {
      const a = ANIMAL_LIST.find((x) => x.id === id) || { name: id, icon: '🐄' };
      return { kind: 'animal', id, name: a.name, icon: a.icon };
    }
    const npc = NPC_LIST.find((x) => x.id === id) || { name: id, icon: '🧑' };
    return { kind: 'npc', id, name: npc.name, icon: npc.icon };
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

    this.overlay.querySelectorAll<HTMLButtonElement>('.hb-sel-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playButton();
        this.engine.selectHotbarSlot(Number(btn.dataset.hbSelect));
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
        const item = this.resolveItemMeta(kind, id);
        if (this.engine.settings.mode === 'supervivencia') {
          const bagQty = this.engine.bag[`${kind}:${id}`] || 1;
          item.count = Math.min(MAX_STACK_SIZE, bagQty);
        }
        this.engine.equipItemToActiveSlot(item);
        this.render();
      });
    });
  }

  /**
   * 34x34 Block Creator UI & Logic (preserved 100%)
   */
  private renderBlockDesigner() {
    const canvasSize = DESIGNER_GRID * DESIGNER_CELL_PX;
    this.overlay.innerHTML = `
      <div class="inv-panel w-full max-w-2xl max-h-[94vh] flex flex-col p-3 overflow-y-auto">
        <div class="flex items-center justify-between pb-2 border-b-2 border-[#8a734a]">
          <span class="font-black text-sm sm:text-base">CREADOR DE BLOQUES 3D (34×34 • ${this.engine.customBlocks.length}/${MAX_CUSTOM_BLOCKS})</span>
          <button id="des-back" class="inv-slot px-3 py-1 font-black text-xs">← Volver</button>
        </div>

        <div class="flex flex-col sm:flex-row gap-3 pt-3 items-center sm:items-start justify-center">
          <canvas id="des-canvas" width="${canvasSize}" height="${canvasSize}" class="border-4 border-[#2b1d12] bg-white touch-none cursor-crosshair shrink-0" style="width:240px;height:240px;image-rendering:pixelated"></canvas>

          <div class="flex-1 flex flex-col gap-2.5 w-full">
            <input id="des-name" type="text" maxlength="18" value="${this.blockName}" class="w-full px-2.5 py-1.5 bg-[#f5ebd6] border-2 border-[#5c4028] font-bold text-xs text-[#2b1d12]" placeholder="Nombre de tu bloque..." />

            <div class="grid grid-cols-3 gap-1.5">
              <button data-tool="pencil" class="des-tool py-1.5 text-xs font-black ${this.tool === 'pencil' ? 'inv-slot-active' : 'inv-slot'}">Lápiz</button>
              <button data-tool="eraser" class="des-tool py-1.5 text-xs font-black ${this.tool === 'eraser' ? 'inv-slot-active' : 'inv-slot'}">Borrar</button>
              <button data-tool="fill" class="des-tool py-1.5 text-xs font-black ${this.tool === 'fill' ? 'inv-slot-active' : 'inv-slot'}">Relleno</button>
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
              Guardar Bloque 3D y Equipar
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
