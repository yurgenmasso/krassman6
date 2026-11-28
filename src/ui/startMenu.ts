import { Difficulty, GameMode, GameSettings } from '../types';
import { FULL_TITLE } from '../config/version';
import { sfx } from '../audio/sfx';

export interface StartMenuHandlers {
  onStartNew: (settings: GameSettings) => void;
  onContinue: (settings: GameSettings) => void;
  onResume: () => void;
  onSaveNow: () => void;
  onUpdateSettings: (settings: GameSettings) => void;
}

export class StartAndPauseMenus {
  private overlay: HTMLDivElement;

  constructor(private uiRoot: HTMLElement, private handlers: StartMenuHandlers) {
    this.overlay = document.createElement('div');
    this.overlay.className =
      'fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 pointer-events-auto';
    this.uiRoot.appendChild(this.overlay);
  }

  public hide() {
    this.overlay.classList.add('hidden');
    this.overlay.classList.remove('flex');
    this.overlay.innerHTML = '';
  }

  private show(html: string) {
    this.overlay.innerHTML = html;
    this.overlay.classList.remove('hidden');
    this.overlay.classList.add('flex');
  }

  public showStartMenu(hasSave: boolean, current: GameSettings) {
    const draft: GameSettings = { ...current };

    const render = () => {
      this.show(`
        <div class="bg-slate-900/95 border-2 border-cyan-400/40 rounded-3xl max-w-xl w-full p-5 shadow-2xl max-h-[94vh] overflow-y-auto text-center">
          <div class="inline-block px-3 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[11px] font-bold mb-1.5">
            MUNDO INFINITO VOXEL • ANDROID 60 FPS
          </div>
          <h1 class="text-3xl sm:text-4xl font-black tracking-tight bg-gradient-to-r from-amber-300 via-cyan-300 to-emerald-300 bg-clip-text text-transparent mb-3">
            ${FULL_TITLE}
          </h1>

          <!-- Modo de Juego -->
          <div class="mb-3 text-left">
            <div class="text-[11px] font-bold text-slate-400 uppercase mb-1.5">Modo de Juego</div>
            <div class="grid grid-cols-2 gap-2">
              ${(
                [
                  ['creativo', '✨ Creativo', 'Todo libre, vuelo y sin daño'],
                  ['supervivencia', '❤️ Supervivencia', 'Vida, hambre, minería y efectos'],
                ] as Array<[GameMode, string, string]>
              )
                .map(
                  ([m, title, desc]) => `
                <button data-mode="${m}" class="mode-btn p-2.5 rounded-xl border text-left transition ${
                    draft.mode === m
                      ? 'bg-cyan-500/25 border-cyan-300 text-white'
                      : 'bg-slate-800/80 border-slate-700 text-slate-300'
                  }">
                  <div class="font-black text-sm">${title}</div>
                  <div class="text-[11px] opacity-80">${desc}</div>
                </button>`
                )
                .join('')}
            </div>
          </div>

          <!-- Dificultad -->
          <div class="mb-3 text-left">
            <div class="text-[11px] font-bold text-slate-400 uppercase mb-1.5">Dificultad</div>
            <div class="grid grid-cols-4 gap-1.5">
              ${(
                [
                  ['pacifico', '🕊️ Pacífico'],
                  ['facil', '🌱 Fácil'],
                  ['normal', '⚔️ Normal'],
                  ['dificil', '🔥 Difícil'],
                ] as Array<[Difficulty, string]>
              )
                .map(
                  ([d, label]) => `
                <button data-diff="${d}" class="diff-btn py-2 px-1.5 rounded-xl border font-bold text-xs ${
                    draft.difficulty === d
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-slate-800/80 text-slate-200 border-slate-700'
                  }">
                  ${label}
                </button>`
                )
                .join('')}
            </div>
          </div>

          <!-- Ajustes Rápidos -->
          <div class="grid grid-cols-2 gap-3 bg-slate-800/70 border border-slate-700 rounded-2xl p-3 mb-4 text-left">
            <div>
              <div class="flex justify-between text-xs font-bold text-slate-300 mb-1">
                <span>👁️ Visión</span><span>${draft.renderDistance} chunks</span>
              </div>
              <input id="sl-dist" type="range" min="3" max="5" step="1" value="${draft.renderDistance}" class="w-full accent-cyan-400" />
            </div>
            <div>
              <div class="flex justify-between text-xs font-bold text-slate-300 mb-1">
                <span>🔊 Volumen</span><span>${Math.round(draft.volume * 100)}%</span>
              </div>
              <input id="sl-vol" type="range" min="0" max="100" step="10" value="${Math.round(draft.volume * 100)}" class="w-full accent-emerald-400" />
            </div>
          </div>

          <div class="flex flex-col sm:flex-row gap-2.5">
            ${
              hasSave
                ? `<button id="btn-continue" class="flex-1 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-lg">
                    ▶️ Continuar Mundo
                  </button>`
                : ''
            }
            <button id="btn-new-world" class="flex-1 py-3 rounded-2xl bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-400 hover:to-cyan-400 text-white font-black text-sm shadow-lg">
              🌍 Crear Mundo Nuevo
            </button>
          </div>
        </div>
      `);

      this.overlay.querySelectorAll<HTMLButtonElement>('.mode-btn').forEach((b) => {
        b.addEventListener('click', () => {
          sfx.unlock();
          sfx.playButton();
          draft.mode = b.dataset.mode as GameMode;
          render();
        });
      });

      this.overlay.querySelectorAll<HTMLButtonElement>('.diff-btn').forEach((b) => {
        b.addEventListener('click', () => {
          sfx.unlock();
          sfx.playButton();
          draft.difficulty = b.dataset.diff as Difficulty;
          render();
        });
      });

      this.overlay.querySelector<HTMLInputElement>('#sl-dist')?.addEventListener('input', (e) => {
        draft.renderDistance = Number((e.currentTarget as HTMLInputElement).value);
        render();
      });

      this.overlay.querySelector<HTMLInputElement>('#sl-vol')?.addEventListener('input', (e) => {
        draft.volume = Number((e.currentTarget as HTMLInputElement).value) / 100;
        sfx.volume = draft.volume;
        render();
      });

      this.overlay.querySelector('#btn-new-world')?.addEventListener('click', () => {
        sfx.unlock();
        sfx.playButton();
        this.hide();
        this.handlers.onStartNew(draft);
      });

      this.overlay.querySelector('#btn-continue')?.addEventListener('click', () => {
        sfx.unlock();
        sfx.playButton();
        this.hide();
        this.handlers.onContinue(draft);
      });
    };

    render();
  }

  public showPauseMenu(current: GameSettings, hasSave: boolean) {
    const draft: GameSettings = { ...current };
    const render = () => {
      this.show(`
        <div class="bg-slate-900/95 border-2 border-slate-600 rounded-3xl max-w-md w-full p-5 shadow-2xl max-h-[92vh] overflow-y-auto">
          <div class="flex items-center justify-between mb-3">
            <h2 class="text-lg font-black text-white">⚙️ Pausa — ${FULL_TITLE}</h2>
            <button id="pm-x" class="px-2.5 py-1 rounded-lg bg-slate-800 text-xs font-bold">✕</button>
          </div>

          <div class="space-y-2.5">
            <button id="pm-resume" class="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-sm">
              ▶️ Continuar Jugando
            </button>
            <button id="pm-save" class="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs">
              💾 Guardar Mundo Ahora
            </button>

            <div class="bg-slate-800/80 rounded-2xl p-3 space-y-2 border border-slate-700">
              <div class="flex items-center justify-between text-xs font-bold">
                <span>Modo:</span>
                <button id="pm-mode" class="px-3 py-1 rounded-lg bg-cyan-500 text-slate-950 font-black">
                  ${draft.mode === 'creativo' ? '✨ Creativo' : '❤️ Supervivencia'}
                </button>
              </div>
              <div>
                <div class="flex justify-between text-xs font-bold text-slate-300 mb-1">
                  <span>👁️ Distancia Visión</span><span>${draft.renderDistance} chunks</span>
                </div>
                <input id="pm-dist" type="range" min="3" max="5" step="1" value="${draft.renderDistance}" class="w-full accent-cyan-400" />
              </div>
              <div>
                <div class="flex justify-between text-xs font-bold text-slate-300 mb-1">
                  <span>🔊 Volumen</span><span>${Math.round(draft.volume * 100)}%</span>
                </div>
                <input id="pm-vol" type="range" min="0" max="100" step="10" value="${Math.round(draft.volume * 100)}" class="w-full accent-emerald-400" />
              </div>
            </div>

            <button id="pm-main" class="w-full py-2.5 rounded-xl bg-slate-700 text-white font-bold text-xs">
              🏠 Volver al Menú Principal
            </button>
          </div>
        </div>
      `);

      const close = () => {
        sfx.playButton();
        this.hide();
        this.handlers.onResume();
      };
      this.overlay.querySelector('#pm-x')?.addEventListener('click', close);
      this.overlay.querySelector('#pm-resume')?.addEventListener('click', close);

      this.overlay.querySelector('#pm-save')?.addEventListener('click', () => {
        sfx.playButton();
        this.handlers.onSaveNow();
        this.hide();
        this.handlers.onResume();
      });

      this.overlay.querySelector('#pm-mode')?.addEventListener('click', () => {
        sfx.playButton();
        draft.mode = draft.mode === 'creativo' ? 'supervivencia' : 'creativo';
        this.handlers.onUpdateSettings(draft);
        render();
      });

      this.overlay.querySelector<HTMLInputElement>('#pm-dist')?.addEventListener('input', (e) => {
        draft.renderDistance = Number((e.currentTarget as HTMLInputElement).value);
        this.handlers.onUpdateSettings(draft);
        render();
      });

      this.overlay.querySelector<HTMLInputElement>('#pm-vol')?.addEventListener('input', (e) => {
        draft.volume = Number((e.currentTarget as HTMLInputElement).value) / 100;
        this.handlers.onUpdateSettings(draft);
        render();
      });

      this.overlay.querySelector('#pm-main')?.addEventListener('click', () => {
        sfx.playButton();
        this.handlers.onSaveNow();
        this.showStartMenu(hasSave || true, draft);
      });
    };
    render();
  }
}
