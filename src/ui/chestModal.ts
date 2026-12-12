import { MAX_CHEST_SLOTS, MAX_STACK_SIZE, TRUCK_CARGO_SLOTS } from '../config/version';
import { PlacedFurnitureRecord } from '../types';
import { LiveVehicle } from '../mods/vehicles';
import { KrassmanEngine } from '../engine/gameEngine';
import { sfx } from '../audio/sfx';

/**
 * Tactile Storage Modal supporting:
 * 1. Persistent 20-Slot Chests (MAX_CHEST_SLOTS = 20, max 64 per stack)
 * 2. Cargo Truck 50-Stack Trunk (TRUCK_CARGO_SLOTS = 50, max 64 per stack)
 */
export class ChestModal {
  private overlay: HTMLDivElement;
  private mode: 'chest' | 'truck' = 'chest';
  private activeChestKey: string | null = null;
  private activeRecord: PlacedFurnitureRecord | null = null;
  private activeTruck: LiveVehicle | null = null;

  constructor(private uiRoot: HTMLElement, private engine: KrassmanEngine) {
    this.overlay = document.createElement('div');
    this.overlay.className =
      'fixed inset-0 z-50 hidden items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-4 pointer-events-auto';
    this.uiRoot.appendChild(this.overlay);
  }

  public open(chestKey: string, rec: PlacedFurnitureRecord) {
    this.mode = 'chest';
    this.activeChestKey = chestKey;
    this.activeRecord = rec;
    this.activeTruck = null;
    this.engine.paused = true;
    this.overlay.classList.remove('hidden');
    this.overlay.classList.add('flex');
    this.render();
  }

  public openTruckCargo(truck: LiveVehicle) {
    this.mode = 'truck';
    this.activeTruck = truck;
    this.activeChestKey = null;
    this.activeRecord = null;
    this.engine.paused = true;
    this.overlay.classList.remove('hidden');
    this.overlay.classList.add('flex');
    this.render();
  }

  public close() {
    this.activeChestKey = null;
    this.activeRecord = null;
    this.activeTruck = null;
    this.overlay.classList.add('hidden');
    this.overlay.classList.remove('flex');
    this.overlay.innerHTML = '';
    this.engine.paused = false;
  }

  private renderItemGraphic(kind: string, blockId: number | undefined, icon: string, name: string): string {
    if (kind === 'block' && blockId) {
      const preview = this.engine.atlas.tilePreviews.get(blockId as never);
      if (preview) {
        return `<img src="${preview}" class="w-6 h-6 sm:w-7 sm:h-7" style="image-rendering:pixelated" alt="${name}" />`;
      }
    }
    return `<span class="text-lg sm:text-xl leading-none">${icon}</span>`;
  }

  private render() {
    const isTruck = this.mode === 'truck';
    const maxSlots = isTruck ? TRUCK_CARGO_SLOTS : MAX_CHEST_SLOTS;
    const entries = isTruck
      ? this.activeTruck?.cargo || []
      : this.activeChestKey
      ? this.engine.getChestContents(this.activeChestKey)
      : [];

    const title = isTruck
      ? `🚚 BAÚL DEL CAMIÓN (${entries.length} / ${maxSlots} stacks)`
      : `🧰 COFRE (${entries.length} / ${maxSlots})`;
    const subBadge = isTruck
      ? `Máx. ${maxSlots} × ${MAX_STACK_SIZE} ítems`
      : this.activeRecord
      ? `Posición: ${Math.floor(this.activeRecord.x)}, ${Math.floor(this.activeRecord.y)}, ${Math.floor(this.activeRecord.z)}`
      : '';

    const gridColsClass = isTruck ? 'grid-cols-5 sm:grid-cols-10' : 'grid-cols-5';

    const slotsHtml = Array.from({ length: maxSlots }, (_, idx) => {
      const entry = entries[idx];
      if (!entry) {
        return `
          <div class="inv-slot h-12 sm:h-13 flex items-center justify-center opacity-50">
            <span class="text-[9px] text-[#5c4028] font-bold">${idx + 1}</span>
          </div>
        `;
      }
      return `
        <button data-slot-idx="${idx}" title="Toca para sacar ${entry.item.name}" class="chest-take-btn inv-slot h-12 sm:h-13 p-0.5 flex flex-col items-center justify-center relative hover:bg-[#f5d784]">
          ${this.renderItemGraphic(entry.item.kind, entry.item.blockId, entry.item.icon, entry.item.name)}
          <span class="text-[8px] font-black truncate w-full text-center">${entry.item.name}</span>
          <span class="absolute top-0 right-0.5 text-[9px] font-black text-[#2b1d12] bg-[#f5ebd6]/90 px-0.5 rounded">${entry.count}</span>
        </button>
      `;
    }).join('');

    const hotbarHtml = this.engine.hotbar
      .map((item, idx) => {
        if (!item) {
          return `
            <div class="inv-slot h-12 flex items-center justify-center opacity-45">
              <span class="text-[9px] font-bold text-[#5c4028]">#${idx + 1}</span>
            </div>
          `;
        }
        const count =
          this.engine.settings.mode === 'supervivencia'
            ? Math.min(MAX_STACK_SIZE, this.engine.bag[`${item.kind}:${item.id}`] || item.count || 1)
            : Math.min(MAX_STACK_SIZE, item.count || 1);
        return `
          <button data-hb-idx="${idx}" title="Toca para guardar ${item.name}" class="chest-put-btn inv-slot h-12 p-0.5 flex flex-col items-center justify-center relative hover:bg-[#f5d784]">
            ${this.renderItemGraphic(item.kind, item.blockId, item.icon, item.name)}
            <span class="text-[8px] font-black truncate w-full text-center">${item.name}</span>
            <span class="absolute top-0 right-0.5 text-[9px] font-black bg-[#f5ebd6]/90 px-0.5 rounded">${count}</span>
          </button>
        `;
      })
      .join('');

    this.overlay.innerHTML = `
      <div class="inv-panel w-full ${isTruck ? 'max-w-4xl' : 'max-w-2xl'} max-h-[92vh] flex flex-col p-3">
        <div class="flex items-center justify-between pb-2 border-b-2 border-[#8a734a] mb-2 shrink-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-black text-sm sm:text-base">${title}</span>
            <span class="text-[10px] bg-[#b89f72] px-2 py-0.5 border border-[#5c4028] font-bold">${subBadge}</span>
          </div>
          <button id="chest-close" class="inv-slot px-3 py-1 font-black text-xs hover:bg-[#f5d784]">✕ CERRAR</button>
        </div>

        <div class="text-[11px] font-black mb-1 flex items-center justify-between shrink-0">
          <span>📦 CONTENIDO (toca para sacar • Máx. ${MAX_STACK_SIZE}/stack)</span>
        </div>
        <div class="grid ${gridColsClass} gap-1 bg-[#cbb283] border-2 border-[#5c4028] p-1.5 mb-2.5 overflow-y-auto flex-1 min-h-0">
          ${slotsHtml}
        </div>

        <div class="text-[11px] font-black mb-1 shrink-0">🎒 TU BARRA RÁPIDA (toca para guardar)</div>
        <div class="grid grid-cols-9 gap-1 bg-[#cbb283] border-2 border-[#5c4028] p-1.5 shrink-0">
          ${hotbarHtml}
        </div>
      </div>
    `;

    this.overlay.querySelector('#chest-close')?.addEventListener('click', () => {
      sfx.playButton();
      this.close();
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('.chest-take-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.slotIdx);
        sfx.playButton();
        if (isTruck && this.activeTruck) {
          this.engine.withdrawFromTruck(this.activeTruck, idx);
        } else if (this.activeChestKey) {
          this.engine.withdrawFromChest(this.activeChestKey, idx);
        }
        this.render();
      });
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('.chest-put-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hbIdx = Number(btn.dataset.hbIdx);
        sfx.playButton();
        if (isTruck && this.activeTruck) {
          this.engine.depositHotbarSlotToTruck(this.activeTruck, hbIdx);
        } else if (this.activeChestKey) {
          this.engine.depositHotbarSlotToChest(this.activeChestKey, hbIdx);
        }
        this.render();
      });
    });
  }
}
