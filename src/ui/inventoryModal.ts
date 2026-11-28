import {
  ArmorSlot,
  ArmorTier,
  BlockId,
  HotbarItem,
  InventoryTab,
} from '../types';
import { ARMOR_TIERS, BLOCK_CATALOG, CONSTRUCTION_BLOCKS } from '../data/catalog';
import { FURNITURE_LIST } from '../mods/furniture';
import { VEHICLE_LIST } from '../mods/vehicles';
import { NUKE_LIST } from '../mods/nukes';
import { VILLAGER_LIST, WARRIOR_LIST } from '../mods/npcs';
import { KrassmanEngine } from '../engine/gameEngine';
import { sfx } from '../audio/sfx';

const DESIGNER_PALETTE = [
  '#ffffff', '#cbd5e1', '#475569', '#0f172a',
  '#ef4444', '#f97316', '#facc15', '#84cc16',
  '#22c55e', '#14b8a6', '#38bdf8', '#2563eb',
  '#8b5cf6', '#ec4899', '#92400e', '#fde68a',
];

export class InventoryModal {
  private overlay: HTMLDivElement;
  private activeTab: InventoryTab = 'construccion';
  private showDesigner = false;

  // Block Designer state
  private pixels: string[] = Array(256).fill('#38bdf8');
  private selectedColor = '#ef4444';
  private tool: 'pencil' | 'eraser' | 'fill' = 'pencil';
  private blockName = 'Mi Dibujo';
  private isPainting = false;

  constructor(private uiRoot: HTMLElement, private engine: KrassmanEngine) {
    this.overlay = document.createElement('div');
    this.overlay.className =
      'fixed inset-0 z-40 hidden items-center justify-center bg-black/65 p-2 sm:p-4 pointer-events-auto';
    this.uiRoot.appendChild(this.overlay);
  }

  public open() {
    this.engine.paused = true;
    this.showDesigner = false;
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

    const tabs: Array<[InventoryTab, string, string]> = [
      ['construccion', '🧱', 'Construcción'],
      ['muebles', '🛋️', 'Muebles'],
      ['vehiculos', '🚗', 'Vehículos'],
      ['nucleares', '☢️', 'Nucleares'],
      ['aldeanos', '🧑‍🌾', 'Aldeanos'],
      ['creaciones', '🎨', 'Mis Creaciones'],
    ];

    const armor = this.engine.armor;
    const helmetColor = ARMOR_TIERS[armor.casco].color;
    const chestColor = ARMOR_TIERS[armor.pechera].color;
    const legsColor = ARMOR_TIERS[armor.pantalon].color;
    const bootsColor = ARMOR_TIERS[armor.botas].color;

    this.overlay.innerHTML = `
      <div class="parchment-panel w-full max-w-4xl h-[92vh] max-h-[540px] flex flex-col p-2.5 sm:p-3">
        <!-- Header -->
        <div class="flex items-center justify-between pb-2 border-b-2 border-[#8a734a] shrink-0">
          <div class="flex items-center gap-2">
            <span class="font-black text-sm sm:text-base">📦 INVENTARIO — KRASSMAN 6</span>
            <span class="text-[11px] bg-[#b89f72] px-2 py-0.5 border border-[#5c4028] font-bold">
              Ranura activa: #${this.engine.activeSlot + 1}
            </span>
          </div>
          <button id="inv-close" class="parchment-slot px-3 py-1 font-black text-xs hover:bg-[#f5d784]">
            ✕ CERRAR
          </button>
        </div>

        <!-- Split Body: Left (Tabs + Item Grid) | Right (Armadura + Voxel Character) -->
        <div class="flex-1 flex gap-2.5 pt-2 min-h-0 overflow-hidden">
          <!-- LEFT HALF -->
          <div class="flex-[1.55] flex gap-2 min-w-0 min-h-0">
            <!-- Vertical Category Tabs -->
            <div class="flex flex-col gap-1 shrink-0 w-24 sm:w-32 overflow-y-auto scrollbar-none">
              ${tabs
                .map(
                  ([id, ic, label]) => `
                <button data-tab="${id}" class="inv-tab text-left px-2 py-2 text-[11px] font-black flex items-center gap-1.5 ${
                    id === this.activeTab ? 'parchment-slot-active' : 'parchment-slot'
                  }">
                  <span>${ic}</span>
                  <span class="truncate">${label}</span>
                </button>`
                )
                .join('')}
            </div>

            <!-- Item Grid -->
            <div id="inv-grid-container" class="flex-1 bg-[#cbb283] border-2 border-[#5c4028] p-2 overflow-y-auto">
              ${this.buildLeftGridHtml()}
            </div>
          </div>

          <!-- RIGHT HALF: ARMADURA & PERSONAJE VOXEL -->
          <div class="flex-1 bg-[#cbb283] border-2 border-[#5c4028] p-2.5 flex flex-col justify-between min-w-[200px] overflow-y-auto">
            <div class="text-center font-black text-xs sm:text-sm border-b-2 border-[#8a734a] pb-1">
              🛡️ ARMADURA
            </div>

            <!-- Voxel Character Visual + 4 Armor Slots -->
            <div class="flex items-center justify-around gap-2 my-2">
              <!-- Live Voxel Character Preview -->
              <div class="flex flex-col items-center bg-[#9e865a] border-2 border-[#5c4028] px-4 py-3">
                <!-- Head + Helmet -->
                <div class="w-10 h-10 bg-[#fde68a] border-2 border-[#2b1d12] relative flex items-center justify-center">
                  ${
                    armor.casco !== 'none'
                      ? `<div class="absolute top-0 left-0 right-0 h-4 border-b-2 border-black/40" style="background:${helmetColor}"></div>`
                      : ''
                  }
                  <div class="flex gap-2 mt-1">
                    <div class="w-1.5 h-1.5 bg-slate-900"></div>
                    <div class="w-1.5 h-1.5 bg-slate-900"></div>
                  </div>
                </div>
                <!-- Torso + Chestplate -->
                <div class="flex items-start">
                  <div class="w-3 h-11 bg-[#fde68a] border-2 border-[#2b1d12]"></div>
                  <div class="w-10 h-12 border-2 border-[#2b1d12]" style="background:${
                    armor.pechera !== 'none' ? chestColor : '#0284c7'
                  }"></div>
                  <div class="w-3 h-11 bg-[#fde68a] border-2 border-[#2b1d12]"></div>
                </div>
                <!-- Legs + Pants + Boots -->
                <div class="flex gap-0.5">
                  <div class="w-4.5 h-10 border-2 border-[#2b1d12] flex flex-col justify-end" style="background:${
                    armor.pantalon !== 'none' ? legsColor : '#1e3a8a'
                  }">
                    ${
                      armor.botas !== 'none'
                        ? `<div class="h-3 border-t-2 border-black/40" style="background:${bootsColor}"></div>`
                        : ''
                    }
                  </div>
                  <div class="w-4.5 h-10 border-2 border-[#2b1d12] flex flex-col justify-end" style="background:${
                    armor.pantalon !== 'none' ? legsColor : '#1e3a8a'
                  }">
                    ${
                      armor.botas !== 'none'
                        ? `<div class="h-3 border-t-2 border-black/40" style="background:${bootsColor}"></div>`
                        : ''
                    }
                  </div>
                </div>
              </div>

              <!-- 4 Armor Slots -->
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
                  <button data-armor-slot="${slot}" class="armor-cycle-btn parchment-slot px-2 py-1.5 text-left text-[11px] font-bold flex items-center justify-between">
                    <span>${label}</span>
                    <span class="px-1.5 py-0.5 text-[10px] border border-black/40 text-white" style="background:${
                      armor[slot] === 'none' ? '#64748b' : ARMOR_TIERS[armor[slot]].color
                    }; color:${armor[slot] === 'oro' || armor[slot] === 'hierro' ? '#0f172a' : '#fff'}">
                      ${ARMOR_TIERS[armor[slot]].name.split(' ')[0]}
                    </span>
                  </button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="text-[10px] text-center font-bold text-[#4a3420]">
              Toca cada ranura para cambiar entre Cuero, Hierro, Oro y Diamante.
            </div>
          </div>
        </div>
      </div>
    `;

    this.bindInventoryEvents();
  }

  private buildLeftGridHtml(): string {
    if (this.activeTab === 'construccion') {
      return `
        <div class="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
          ${CONSTRUCTION_BLOCKS.map((bId) => {
            const meta = BLOCK_CATALOG[bId];
            const preview = this.engine.atlas.tilePreviews.get(bId);
            return `
              <button data-kind="block" data-id="${bId}" class="inv-item parchment-slot p-1.5 flex flex-col items-center justify-center hover:bg-[#f5d784]">
                <img src="${preview}" class="w-8 h-8" style="image-rendering:pixelated" alt="${meta.name}" />
                <span class="text-[10px] font-bold mt-1 truncate w-full text-center">${meta.name}</span>
              </button>
            `;
          }).join('')}
        </div>
      `;
    }

    if (this.activeTab === 'muebles') {
      return `
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
          ${FURNITURE_LIST.map(
            (f) => `
            <button data-kind="furniture" data-id="${f.id}" class="inv-item parchment-slot p-2 flex flex-col items-center text-center hover:bg-[#f5d784]">
              <span class="text-2xl">${f.icon}</span>
              <span class="text-xs font-black mt-0.5">${f.name}</span>
              <span class="text-[10px] text-[#4a3420] leading-tight mt-0.5">${f.hint}</span>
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
            <button data-kind="vehicle" data-id="${v.id}" class="inv-item parchment-slot p-2.5 flex flex-col items-center text-center hover:bg-[#f5d784]">
              <span class="text-3xl">${v.icon}</span>
              <span class="text-xs font-black mt-1">${v.name}</span>
              <span class="text-[10px] text-[#4a3420] leading-tight mt-0.5">${v.hint}</span>
            </button>`
          ).join('')}
        </div>
      `;
    }

    if (this.activeTab === 'nucleares') {
      return `
        <div class="grid grid-cols-2 gap-2">
          ${NUKE_LIST.map(
            (n) => `
            <button data-kind="nuke" data-id="${n.id}" class="inv-item parchment-slot p-2.5 flex flex-col items-center text-center hover:bg-[#f5d784]">
              <span class="text-3xl">${n.icon}</span>
              <span class="text-xs font-black mt-1">${n.name}</span>
              <span class="text-[10px] text-[#4a3420] leading-tight mt-0.5">${n.hint}</span>
            </button>`
          ).join('')}
        </div>
      `;
    }

    if (this.activeTab === 'aldeanos') {
      return `
        <div class="space-y-3">
          <div>
            <div class="text-xs font-black mb-1.5 text-emerald-950">🧑‍🌾 ALDEANOS PACÍFICOS (POR OFICIO)</div>
            <div class="grid grid-cols-2 gap-1.5">
              ${VILLAGER_LIST.map(
                (v) => `
                <button data-kind="npc" data-id="${v.id}" class="inv-item parchment-slot p-2 flex items-center gap-2 text-left hover:bg-[#f5d784]">
                  <div class="w-9 h-9 rounded-full border-2 border-[#2b1d12] flex items-center justify-center text-lg shrink-0" style="background:${v.eggColor}">
                    ${v.icon}
                  </div>
                  <div class="min-w-0">
                    <div class="text-[11px] font-black truncate">${v.name}</div>
                    <div class="text-[9px] text-[#4a3420] leading-tight">${v.hint}</div>
                  </div>
                </button>`
              ).join('')}
            </div>
          </div>

          <div class="pt-2 border-t-2 border-[#8a734a]">
            <div class="text-xs font-black mb-1.5 text-rose-950">⚔️ GUERREROS (SOLO SI DECIDES SACARLOS)</div>
            <div class="grid grid-cols-2 gap-1.5">
              ${WARRIOR_LIST.map(
                (w) => `
                <button data-kind="npc" data-id="${w.id}" class="inv-item parchment-slot p-2 flex items-center gap-2 text-left hover:bg-[#f5d784]">
                  <div class="w-9 h-9 rounded-full border-2 border-[#2b1d12] flex items-center justify-center text-lg shrink-0 text-white" style="background:${w.eggColor}">
                    ${w.icon}
                  </div>
                  <div class="min-w-0">
                    <div class="text-[11px] font-black truncate">${w.name}</div>
                    <div class="text-[9px] text-[#4a3420] leading-tight">${w.hint}</div>
                  </div>
                </button>`
              ).join('')}
            </div>
          </div>
        </div>
      `;
    }

    // Mis Creaciones (Block Designer!)
    return `
      <div class="space-y-3">
        <button id="btn-open-designer" class="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm border-2 border-[#2b1d12] shadow">
          🎨 + Diseñar Bloque Nuevo (Lienzo 16×16)
        </button>

        ${
          this.engine.customBlocks.length === 0
            ? `<div class="text-xs font-bold text-center text-[#4a3420] py-6">
                Aún no has dibujado bloques propios. ¡Pulsa el botón verde para crear tu primer bloque 3D!
               </div>`
            : `<div class="grid grid-cols-3 sm:grid-cols-4 gap-2">
                ${this.engine.customBlocks
                  .map((cb) => {
                    const preview = this.engine.atlas.tilePreviews.get(cb.blockId);
                    return `
                      <button data-kind="block" data-id="${cb.blockId}" class="inv-item parchment-slot p-2 flex flex-col items-center hover:bg-[#f5d784]">
                        <img src="${preview}" class="w-10 h-10 border border-black/40" style="image-rendering:pixelated" alt="${cb.name}" />
                        <span class="text-[10px] font-black mt-1 truncate w-full text-center">${cb.name}</span>
                      </button>
                    `;
                  })
                  .join('')}
               </div>`
        }
      </div>
    `;
  }

  private bindInventoryEvents() {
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
      this.blockName = `Mi Bloque ${this.engine.customBlocks.length + 1}`;
      this.render();
    });

    // Armor cycle buttons
    const order: ArmorTier[] = ['none', 'cuero', 'hierro', 'oro', 'diamante'];
    this.overlay.querySelectorAll<HTMLButtonElement>('.armor-cycle-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playButton();
        const slot = btn.dataset.armorSlot as ArmorSlot;
        const cur = this.engine.armor[slot];
        const next = order[(order.indexOf(cur) + 1) % order.length];
        this.engine.setArmorPiece(slot, next);
        this.render();
      });
    });

    // Item click -> equip into active hotbar slot & close
    this.overlay.querySelectorAll<HTMLButtonElement>('.inv-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playButton();
        const kind = btn.dataset.kind as HotbarItem['kind'];
        const id = btn.dataset.id!;
        let item: HotbarItem;

        if (kind === 'block') {
          const bId = Number(id) as BlockId;
          item = { kind: 'block', id, name: BLOCK_CATALOG[bId].name, icon: '🧱', blockId: bId };
        } else if (kind === 'furniture') {
          const f = FURNITURE_LIST.find((x) => x.id === id)!;
          item = { kind: 'furniture', id, name: f.name, icon: f.icon };
        } else if (kind === 'vehicle') {
          const v = VEHICLE_LIST.find((x) => x.id === id)!;
          item = { kind: 'vehicle', id, name: v.name, icon: v.icon };
        } else if (kind === 'nuke') {
          const n = NUKE_LIST.find((x) => x.id === id)!;
          item = { kind: 'nuke', id, name: n.name, icon: n.icon };
        } else {
          const npc = [...VILLAGER_LIST, ...WARRIOR_LIST].find((x) => x.id === id)!;
          item = { kind: 'npc', id, name: npc.name, icon: npc.icon };
        }

        this.engine.equipItemToActiveSlot(item);
        this.close();
      });
    });
  }

  /**
   * Kid-friendly 16x16 tactile Pixel Block Designer
   */
  private renderBlockDesigner() {
    this.overlay.innerHTML = `
      <div class="parchment-panel w-full max-w-2xl max-h-[94vh] flex flex-col p-3 overflow-y-auto">
        <div class="flex items-center justify-between pb-2 border-b-2 border-[#8a734a]">
          <span class="font-black text-sm sm:text-base">🎨 DISEÑAR BLOQUE 3D (16×16)</span>
          <button id="des-back" class="parchment-slot px-3 py-1 font-black text-xs">← Volver</button>
        </div>

        <div class="flex flex-col sm:flex-row gap-3 pt-3 items-center sm:items-start justify-center">
          <!-- 16x16 Interactive Canvas -->
          <canvas id="des-canvas" width="256" height="256" class="border-4 border-[#2b1d12] bg-white touch-none cursor-crosshair shrink-0" style="width:240px;height:240px;image-rendering:pixelated"></canvas>

          <!-- Tools + 16-Color Palette -->
          <div class="flex-1 flex flex-col gap-2.5 w-full">
            <input id="des-name" type="text" maxlength="18" value="${this.blockName}" class="w-full px-2.5 py-1.5 bg-[#f5ebd6] border-2 border-[#5c4028] font-bold text-xs text-[#2b1d12]" placeholder="Nombre de tu bloque..." />

            <div class="grid grid-cols-3 gap-1.5">
              <button data-tool="pencil" class="des-tool py-1.5 text-xs font-black ${this.tool === 'pencil' ? 'parchment-slot-active' : 'parchment-slot'}">✏️ Lápiz</button>
              <button data-tool="eraser" class="des-tool py-1.5 text-xs font-black ${this.tool === 'eraser' ? 'parchment-slot-active' : 'parchment-slot'}">🧽 Borrar</button>
              <button data-tool="fill" class="des-tool py-1.5 text-xs font-black ${this.tool === 'fill' ? 'parchment-slot-active' : 'parchment-slot'}">🪣 Bote</button>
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
      for (let i = 0; i < 256; i++) {
        const x = (i % 16) * 16;
        const y = Math.floor(i / 16) * 16;
        ctx.fillStyle = this.pixels[i];
        ctx.fillRect(x, y, 16, 16);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 1;
      for (let g = 0; g <= 16; g++) {
        ctx.beginPath();
        ctx.moveTo(g * 16, 0);
        ctx.lineTo(g * 16, 256);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, g * 16);
        ctx.lineTo(256, g * 16);
        ctx.stroke();
      }
    };
    redraw();

    const applyAt = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const px = Math.floor(((clientX - rect.left) / rect.width) * 16);
      const py = Math.floor(((clientY - rect.top) / rect.height) * 16);
      if (px < 0 || px >= 16 || py < 0 || py >= 16) return;
      const idx = py * 16 + px;
      const paintCol = this.tool === 'eraser' ? '#ffffff' : this.selectedColor;

      if (this.tool === 'fill') {
        const target = this.pixels[idx];
        if (target === paintCol) return;
        const stack = [[px, py]];
        while (stack.length) {
          const [cx, cy] = stack.pop()!;
          const ci = cy * 16 + cx;
          if (cx < 0 || cx >= 16 || cy < 0 || cy >= 16 || this.pixels[ci] !== target) continue;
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
    window.addEventListener('pointerup', () => (this.isPainting = false), { once: false });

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
      sfx.playStar();
      this.engine.saveCustomBlock(this.blockName, this.pixels);
      this.showDesigner = false;
      this.close();
    });
  }
}
