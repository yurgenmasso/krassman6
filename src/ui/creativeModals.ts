import { CREATIVE_CHALLENGES } from '../data/catalog';
import { KrassmanEngine } from '../engine/gameEngine';
import { sfx } from '../audio/sfx';

export class CreativeModals {
  private overlay: HTMLDivElement;

  constructor(private uiRoot: HTMLElement, private engine: KrassmanEngine) {
    this.overlay = document.createElement('div');
    this.overlay.className =
      'fixed inset-0 z-40 hidden items-center justify-center bg-black/65 p-3 pointer-events-auto';
    this.uiRoot.appendChild(this.overlay);
  }

  public close() {
    this.overlay.classList.add('hidden');
    this.overlay.classList.remove('flex');
    this.overlay.innerHTML = '';
    this.engine.paused = false;
  }

  private openHtml(html: string) {
    this.engine.paused = true;
    this.overlay.innerHTML = html;
    this.overlay.classList.remove('hidden');
    this.overlay.classList.add('flex');
  }

  public openWeatherModal() {
    this.openHtml(`
      <div class="parchment-panel w-full max-w-md p-4">
        <div class="flex items-center justify-between pb-2 border-b-2 border-[#8a734a] mb-3">
          <span class="font-black text-sm">☀️ CLIMA, HORA Y VUELO</span>
          <button id="cm-close" class="parchment-slot px-2.5 py-0.5 font-black text-xs">✕</button>
        </div>

        <div class="grid grid-cols-2 gap-2 mb-3">
          <button data-time="0.12" data-lbl="Amanecer" class="time-btn parchment-slot py-2 font-black text-xs">🌅 Amanecer</button>
          <button data-time="0.25" data-lbl="Mediodía" class="time-btn parchment-slot py-2 font-black text-xs">☀️ Mediodía</button>
          <button data-time="0.49" data-lbl="Atardecer" class="time-btn parchment-slot py-2 font-black text-xs">🌇 Atardecer</button>
          <button data-time="0.76" data-lbl="Noche" class="time-btn parchment-slot py-2 font-black text-xs">🌙 Noche</button>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <button id="cm-rain" class="py-2.5 font-black text-xs ${this.engine.rainEnabled ? 'parchment-slot-active' : 'parchment-slot'}">
            ${this.engine.rainEnabled ? '🌧️ Lluvia: SÍ' : '☀️ Lluvia: NO'}
          </button>
          <button id="cm-fly" class="py-2.5 font-black text-xs ${this.engine.flying ? 'parchment-slot-active' : 'parchment-slot'}">
            ${this.engine.flying ? '🪽 Vuelo: SÍ' : '👟 Vuelo: NO'}
          </button>
        </div>
      </div>
    `);

    this.overlay.querySelector('#cm-close')?.addEventListener('click', () => {
      sfx.playButton();
      this.close();
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('.time-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playButton();
        this.engine.setTimePreset(Number(btn.dataset.time), btn.dataset.lbl!);
        this.close();
      });
    });

    this.overlay.querySelector('#cm-rain')?.addEventListener('click', () => {
      sfx.playButton();
      this.engine.setRainEnabled(!this.engine.rainEnabled);
      this.openWeatherModal();
    });

    this.overlay.querySelector('#cm-fly')?.addEventListener('click', () => {
      sfx.playButton();
      this.engine.toggleFlight();
      this.openWeatherModal();
    });
  }

  public openIdeasModal() {
    const doneCount = this.engine.completedChallenges.length;
    this.openHtml(`
      <div class="parchment-panel w-full max-w-lg max-h-[90vh] flex flex-col p-4">
        <div class="flex items-center justify-between pb-2 border-b-2 border-[#8a734a] mb-2">
          <div>
            <div class="font-black text-sm">💡 LIBRITO DE IDEAS CREATIVAS</div>
            <div class="text-[11px] font-bold text-[#4a3420]">Opcionales y sin tiempo • ⭐ ${doneCount}/${CREATIVE_CHALLENGES.length} estrellitas</div>
          </div>
          <button id="cm-close" class="parchment-slot px-2.5 py-0.5 font-black text-xs">✕</button>
        </div>

        <div class="space-y-2 overflow-y-auto pr-1">
          ${CREATIVE_CHALLENGES.map((c) => {
            const done = this.engine.completedChallenges.includes(c.id);
            return `
              <button data-cid="${c.id}" class="chal-btn w-full text-left p-2.5 flex items-start gap-2.5 ${
                done ? 'parchment-slot-active' : 'parchment-slot'
              }">
                <span class="text-2xl leading-none">${c.icon}</span>
                <div class="flex-1 min-w-0">
                  <div class="font-black text-xs flex items-center justify-between">
                    <span>${c.title}</span>
                    <span>${done ? '⭐ ¡Hecho!' : '☆ Marcar'}</span>
                  </div>
                  <div class="text-[11px] text-[#4a3420] leading-snug mt-0.5">${c.description}</div>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `);

    this.overlay.querySelector('#cm-close')?.addEventListener('click', () => {
      sfx.playButton();
      this.close();
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('.chal-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.engine.toggleChallenge(btn.dataset.cid!);
        this.openIdeasModal();
      });
    });
  }

  public openPauseModal() {
    this.openHtml(`
      <div class="parchment-panel w-full max-w-sm p-4">
        <div class="flex items-center justify-between pb-2 border-b-2 border-[#8a734a] mb-3">
          <span class="font-black text-sm">⚙️ PAUSA — KRASSMAN 6</span>
          <button id="cm-close" class="parchment-slot px-2.5 py-0.5 font-black text-xs">✕</button>
        </div>

        <div class="flex flex-col gap-2">
          <button id="pm-resume" class="py-2.5 bg-emerald-600 text-white font-black text-xs border-2 border-[#2b1d12]">
            ▶️ Continuar Construyendo
          </button>
          <button id="pm-save" class="parchment-slot py-2.5 font-black text-xs">
            💾 Guardar Mundo Ahora
          </button>
          <button id="pm-mute" class="parchment-slot py-2.5 font-black text-xs">
            ${sfx.muted ? '🔇 Sonido: APAGADO' : '🔊 Sonido: ENCENDIDO'}
          </button>
          <button id="pm-reset" class="py-2.5 bg-rose-700 text-white font-black text-xs border-2 border-[#2b1d12] mt-1">
            🌍 Crear Mundo Nuevo (Desde Cero)
          </button>
        </div>
      </div>
    `);

    this.overlay.querySelector('#cm-close')?.addEventListener('click', () => {
      sfx.playButton();
      this.close();
    });
    this.overlay.querySelector('#pm-resume')?.addEventListener('click', () => {
      sfx.playButton();
      this.close();
    });
    this.overlay.querySelector('#pm-save')?.addEventListener('click', () => {
      sfx.playStar();
      this.engine.saveProgress();
      this.close();
    });
    this.overlay.querySelector('#pm-mute')?.addEventListener('click', () => {
      sfx.muted = !sfx.muted;
      this.openPauseModal();
    });
    this.overlay.querySelector('#pm-reset')?.addEventListener('click', () => {
      sfx.playButton();
      this.engine.createFreshWorld();
      this.close();
    });
  }
}
