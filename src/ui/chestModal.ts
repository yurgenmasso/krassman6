import { MAX_CHEST_SLOTS } from '../config/version';
import { PlacedFurnitureRecord } from '../types';
import { KrassmanEngine } from '../engine/gameEngine';
import { sfx } from '../audio/sfx';

/**
 * Tactile 20-Slot Persistent Chest Modal:
 * - Exactly MAX_CHEST_SLOTS (20) slots for up to 20 distinct item types with stack counts.
 * - Tap any hotbar slot to deposit into chest; tap any chest slot to withdraw to player inventory.
 * - Immediately persisted per chest coordinate (x, y, z) in localStorage.
 */
export class ChestModal {
  private overlay: HTMLDivElement;
  private activeChestKey: string | null = null;
  private activeRecord: PlacedFurnitureRecord | null = null;

  constructor(private uiRoot: HTMLElement, private engine: KrassmanEngine) {
    this.overlay = document.createElement('div');
    this.overlay.className =
      'fixed inset-0 z-50 hidden items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-4 pointer-events-auto';
    this.uiRoot.appendChild(this.overlay);
  }

  public open(chestKey: string, rec: PlacedFurnitureRecord) {
    this.activeChestKey = chestKey;
    this.activeRecord = rec;
    this.engine.paused = true;
    this.overlay.classList.remove('hidden');
    this.overlay.classList.add('flex');
    this.render();
  }

  public close() {
    this.activeChestKey = null;
    this.activeRecord = null;
    this.overlay.classList.add('hidden');
    this.overlay.classList.remove('flex');
    this.overlay.innerHTML = '';
    this.engine.paused = false;
  }

  private renderItemGraphic(kind: string, blockId: number | undefined, icon: string, name: string): string {
    if (kind === 'block' && blockId) {
      const preview = this.engine.atlas.tilePreviews.get(blockId as never);
      if (preview) {
        return `<img src="${preview}" class="w-7 h-7 sm:w-8 sm:h-8" style="image-rendering:pixelated" alt="${name}" />`;
      }
    }
    return `<span class="text-xl sm:text-2xl leading-none">${icon}</span>`;
  }

  private render() {
    if (!this.activeChestKey || !this.activeRecord) return;
    const entries = this.engine.getChestContents(this.activeChestKey);
    const cx = Math.floor(this.activeRecord.x);
    const cy = Math.floor(this.activeRecord.y);
    const cz = Math.floor(this.activeRecord.z);

    const chestSlotsHtml = Array.from({ length: MAX_CHEST_SLOTS }, (_, idx) => {
      const entry = entries[idx];
      if (!entry) {
        return `
          <div class="inv-slot h-14 sm:h-16 flex items-center justify-center opacity-55">
            <span class="text-[10px] text-[#5c4028] font-bold">${idx + 1}</span>
          </div>
        `;
      }
      return `
        <button data-chest-idx="${idx}" title="Toca para sacar ${entry.item.name}" class="chest-take-btn inv-slot h-14 sm:h-16 p-1 flex flex-col items-center justify-center relative hover:bg-[#f5d784]">
          ${this.renderItemGraphic(entry.item.kind, entry.item.blockId, entry.item.icon, entry.item.name)}
          <span class="text-[9px] font-black truncate w-full text-center mt-0.5">${entry.item.name}</span>
          <span class="absolute top-0.5 right-1 text-[10px] font-black text-[#2b1d12] bg-[#f5ebd6]/90 px-1 rounded">${entry.count}</span>
        </button>
      `;
    }).join('');

    const hotbarHtml = this.engine.hotbar
      .map((item, idx) => {
        if (!item) {
          return `
            <div class="inv-slot h-13 flex items-center justify-center opacity-45">
              <span class="text-[9px] font-bold text-[#5c4028]">#${idx + 1}</span>
            </div>
          `;
        }
        const count =
          this.engine.settings.mode === 'supervivencia'
            ? this.engine.bag[`${item.kind}:${item.id}`] || item.count || 1
            : item.count || 1;
        return `
          <button data-hb-idx="${idx}" title="Toca para guardar ${item.name} en el cofre" class="chest-put-btn inv-slot h-13 p-1 flex flex-col items-center justify-center relative hover:bg-[#f5d784]">
            ${this.renderItemGraphic(item.kind, item.blockId, item.icon, item.name)}
            <span class="text-[8px] font-black truncate w-full text-center mt-0.5">${item.name}</span>
            ${
              count > 1 || this.engine.settings.mode === 'supervivencia'
                ? `<span class="absolute top-0.5 right-0.5 text-[9px] font-black bg-[#f5ebd6]/90 px-0.5 rounded">${count}</span>`
                : ''
            }
          </button>
        `;
      })
      .join('');

    this.overlay.innerHTML = `
      <div class="inv-panel w-full max-w-2xl max-h-[92vh] flex flex-col p-3 overflow-y-auto">
        <div class="flex items-center justify-between pb-2 border-b-2 border-[#8a734a] mb-2">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-black text-sm sm:text-base">🧰 COFRE (${entries.length} / ${MAX_CHEST_SLOTS})</span>
            <span class="text-[10px] bg-[#b89f72] px-2 py-0.5 border border-[#5c4028] font-bold">
              Posición: ${cx}, ${cy}, ${cz}
            </span>
          </div>
          <button id="chest-close" class="inv-slot px-3 py-1 font-black text-xs hover:bg-[#f5d784]">✕ CERRAR</button>
        </div>

        <div class="text-[11px] font-black mb-1 flex items-center justify-between">
          <span>📦 CONTENIDO DEL COFRE (toca un objeto para sacarlo)</span>
          <span class="text-[10px] text-[#4a3420]">Máx. ${MAX_CHEST_SLOTS} objetos distintos</span>
        </div>
        <div class="grid grid-cols-5 gap-1.5 bg-[#cbb283] border-2 border-[#5c4028] p-2 mb-3">
          ${chestSlotsHtml}
        </div>

        <div class="text-[11px] font-black mb-1">🎒 TU BARRA RÁPIDA (toca un objeto para guardarlo en el cofre)</div>
        <div class="grid grid-cols-9 gap-1 bg-[#cbb283] border-2 border-[#5c4028] p-1.5">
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
        if (!this.activeChestKey) return;
        const idx = Number(btn.dataset.chestIdx);
        sfx.playButton();
        this.engine.withdrawFromChest(this.activeChestKey, idx);
        this.render();
      });
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('.chest-put-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.activeChestKey) return;
        const hbIdx = Number(btn.dataset.hbIdx);
        sfx.playButton();
        this.engine.depositHotbarSlotToChest(this.activeChestKey, hbIdx);
        this.render();
      });
    });
  }
}
