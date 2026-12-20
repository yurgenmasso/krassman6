import * as THREE from 'three';
import { KrassmanEngine } from '../engine/gameEngine';
import { OFFICIAL_VAULT_NUMBERS } from '../world/structures';
import { sfx } from '../audio/sfx';

/**
 * Interactive Tactical Modals:
 * 1. Remote Nuclear Detonator Confirmation UI (with visual representation of the striped gray box, red antenna, orange LED & red button)
 * 2. Underground Nuclear Silo Launch Console (radar map click + exact X/Z coordinates)
 */
export class TacticalModals {
  private overlay: HTMLDivElement;

  constructor(private uiRoot: HTMLElement, private engine: KrassmanEngine) {
    this.overlay = document.createElement('div');
    this.overlay.className =
      'fixed inset-0 z-50 hidden items-center justify-center bg-black/75 backdrop-blur-sm p-3 pointer-events-auto';
    this.uiRoot.appendChild(this.overlay);
  }

  public close() {
    this.overlay.classList.add('hidden');
    this.overlay.classList.remove('flex');
    this.overlay.innerHTML = '';
    this.engine.paused = false;
  }

  public openDetonatorConfirm(linkedCount: number) {
    this.engine.paused = true;
    this.overlay.innerHTML = `
      <div class="bg-slate-800 border-4 border-slate-500 rounded-2xl max-w-sm w-full p-5 text-center shadow-2xl relative">
        <!-- Antenna + Red Tip visual -->
        <div class="flex flex-col items-center -mt-9 mb-2">
          <div class="w-3.5 h-3.5 rounded-full bg-red-500 shadow-lg border border-red-200 animate-pulse"></div>
          <div class="w-1.5 h-6 bg-slate-300"></div>
        </div>

        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-black text-slate-300 uppercase tracking-wider">📟 DETONADOR NUCLEAR REMOTO</span>
          <span class="w-3 h-3 rounded-full bg-orange-500 shadow-[0_0_8px_#f97316]" title="LED Naranja Activo"></span>
        </div>

        <div class="bg-slate-900 border-2 border-slate-600 p-3 rounded-xl mb-4">
          <div class="text-amber-300 font-black text-base">${linkedCount} Bomba(s) Vinculada(s)</div>
          <div class="text-[11px] text-slate-300 mt-1">
            Al confirmar se activarán los 3 anillos nucleares: Cráter, Radiación (hojas, pasto y mutación) y Onda Expansiva.
          </div>
        </div>

        <div class="flex gap-2.5">
          <button id="det-cancel" class="flex-1 py-2.5 rounded-xl bg-slate-700 text-white font-bold text-xs">
            Cancelar
          </button>
          <button id="det-fire" class="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs border-2 border-red-300 shadow-lg">
            🔴 DETONAR AHORA
          </button>
        </div>
      </div>
    `;
    this.overlay.classList.remove('hidden');
    this.overlay.classList.add('flex');

    this.overlay.querySelector('#det-cancel')?.addEventListener('click', () => {
      sfx.playButton();
      this.close();
    });

    this.overlay.querySelector('#det-fire')?.addEventListener('click', () => {
      this.close();
      this.engine.confirmRemoteDetonation();
    });
  }

  public openSiloLaunchConsole(siloPos: THREE.Vector3) {
    this.engine.paused = true;
    let targetX = Math.round(siloPos.x + 32);
    let targetZ = Math.round(siloPos.z);

    const render = () => {
      this.overlay.innerHTML = `
        <div class="bg-slate-900 border-4 border-amber-500/80 rounded-2xl max-w-md w-full p-4 shadow-2xl">
          <div class="flex items-center justify-between border-b border-slate-700 pb-2 mb-3">
            <span class="font-black text-sm text-amber-300">📡 CONSOLA DE LANZAMIENTO — SILO NUCLEAR</span>
            <button id="silo-close" class="px-2 py-0.5 rounded bg-slate-800 text-xs font-bold">✕</button>
          </div>

          <div class="flex flex-col sm:flex-row gap-3 items-center mb-3">
            <!-- Tactical Radar Picker -->
            <canvas id="silo-radar" width="160" height="160" class="border-2 border-emerald-500/70 bg-slate-950 rounded cursor-crosshair shrink-0"></canvas>

            <div class="flex-1 space-y-2 w-full">
              <div class="text-[11px] text-slate-300 font-bold">
                Toca un punto en el radar o escribe las coordenadas de impacto:
              </div>
              <div>
                <label class="text-[10px] text-slate-400 font-bold">Coordenada X</label>
                <input id="silo-x" type="number" value="${targetX}" class="w-full px-2.5 py-1.5 rounded bg-slate-800 border border-slate-600 text-white font-bold text-xs" />
              </div>
              <div>
                <label class="text-[10px] text-slate-400 font-bold">Coordenada Z</label>
                <input id="silo-z" type="number" value="${targetZ}" class="w-full px-2.5 py-1.5 rounded bg-slate-800 border border-slate-600 text-white font-bold text-xs" />
              </div>
            </div>
          </div>

          <button id="silo-launch" class="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs border-2 border-amber-300 shadow-lg">
            🚀 LANZAR MISIL NUCLEAR A (${targetX}, ${targetZ})
          </button>
        </div>
      `;
      this.overlay.classList.remove('hidden');
      this.overlay.classList.add('flex');

      const canvas = this.overlay.querySelector<HTMLCanvasElement>('#silo-radar')!;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#022c22';
      ctx.fillRect(0, 0, 160, 160);
      ctx.strokeStyle = 'rgba(16,185,129,0.35)';
      for (const r of [25, 50, 75]) {
        ctx.beginPath();
        ctx.arc(80, 80, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(80, 0); ctx.lineTo(80, 160);
      ctx.moveTo(0, 80); ctx.lineTo(160, 80);
      ctx.stroke();

      // Silo center dot
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(77, 77, 6, 6);

      // Selected target crosshair (1 px = 1 block around silo)
      const rx = Math.max(6, Math.min(154, 80 + (targetX - siloPos.x)));
      const rz = Math.max(6, Math.min(154, 80 + (targetZ - siloPos.z)));
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rx, rz, 6, 0, Math.PI * 2);
      ctx.stroke();

      canvas.addEventListener('pointerdown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const cx = ((e.clientX - rect.left) / rect.width) * 160;
        const cz = ((e.clientY - rect.top) / rect.height) * 160;
        targetX = Math.round(siloPos.x + (cx - 80));
        targetZ = Math.round(siloPos.z + (cz - 80));
        sfx.playButton();
        render();
      });

      this.overlay.querySelector<HTMLInputElement>('#silo-x')?.addEventListener('change', (e) => {
        targetX = Number((e.currentTarget as HTMLInputElement).value) || 0;
        render();
      });
      this.overlay.querySelector<HTMLInputElement>('#silo-z')?.addEventListener('change', (e) => {
        targetZ = Number((e.currentTarget as HTMLInputElement).value) || 0;
        render();
      });

      this.overlay.querySelector('#silo-close')?.addEventListener('click', () => {
        sfx.playButton();
        this.close();
      });

      this.overlay.querySelector('#silo-launch')?.addEventListener('click', () => {
        this.close();
        this.engine.launchSiloMissileTo(siloPos, targetX, targetZ);
      });
    };

    render();
  }

  /**
   * Tactile selector showing all official Vault numbers when placing a Vault structure manually.
   */
  public openVaultNumberSelector(onSelect: (vaultNumber: number) => void) {
    this.engine.paused = true;
    this.overlay.innerHTML = `
      <div class="bg-slate-900 border-4 border-amber-400/80 rounded-2xl max-w-lg w-full p-4 shadow-2xl max-h-[88vh] flex flex-col">
        <div class="flex items-center justify-between border-b border-slate-700 pb-2 mb-3">
          <div>
            <div class="font-black text-sm text-amber-300">⚙️ ELEGIR NÚMERO DE REFUGIO</div>
            <div class="text-[11px] text-slate-300">Toca el número que aparecerá en la puerta exterior del refugio:</div>
          </div>
          <button id="vn-close" class="px-2.5 py-1 rounded-lg bg-slate-800 text-xs font-bold text-white">✕</button>
        </div>

        <div class="grid grid-cols-6 sm:grid-cols-8 gap-1.5 overflow-y-auto pr-1">
          ${OFFICIAL_VAULT_NUMBERS.map(
            (n) => `
            <button data-vnum="${n}" class="vn-btn py-2 rounded-lg bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-amber-500/50 text-amber-300 font-black text-xs transition">
              ${n}
            </button>`
          ).join('')}
        </div>
      </div>
    `;
    this.overlay.classList.remove('hidden');
    this.overlay.classList.add('flex');

    this.overlay.querySelector('#vn-close')?.addEventListener('click', () => {
      sfx.playButton();
      this.close();
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('.vn-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = Number(btn.dataset.vnum);
        sfx.playButton();
        this.close();
        onSelect(chosen);
      });
    });
  }

  /**
   * Custom Block-Built Vehicle Activation Modal (Krassman 3.0.0)
   */
  public openCustomVehiclePrompt(seatPos: THREE.Vector3) {
    if (document.pointerLockElement) document.exitPointerLock();
    this.engine.paused = true;
    this.overlay.innerHTML = `
      <div class="bg-slate-900 border-4 border-cyan-400/80 rounded-2xl max-w-sm w-full p-5 text-center shadow-2xl">
        <div class="font-black text-base text-cyan-300 mb-2">ASIENTO DE CONDUCTOR</div>
        <div class="text-xs text-slate-300 mb-4">
          Detecta todos los bloques y ruedas conectados a este asiento (sin incluir el suelo) para convertir tu construcción en un vehículo manejable.
        </div>
        <div class="flex flex-col gap-2">
          <button id="cv-activate" class="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs">
            Activar y Conducir Vehículo
          </button>
          <button id="cv-cancel" class="w-full py-2 rounded-xl bg-slate-700 text-white font-bold text-xs">
            Seguir Editando Bloques
          </button>
        </div>
      </div>
    `;
    this.overlay.classList.remove('hidden');
    this.overlay.classList.add('flex');

    this.overlay.querySelector('#cv-activate')?.addEventListener('click', () => {
      this.close();
      this.engine.activateCustomVehicleAt(seatPos);
    });
    this.overlay.querySelector('#cv-cancel')?.addEventListener('click', () => {
      sfx.playButton();
      this.close();
    });
  }
}
