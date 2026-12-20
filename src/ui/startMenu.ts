import { Difficulty, GameMode, GameSettings, WorldMeta } from '../types';
import { FULL_TITLE } from '../config/version';
import { worldStorage } from '../world/worldStorage';
import { sfx } from '../audio/sfx';

export interface StartMenuHandlers {
  onStartNew: (worldName: string, settings: GameSettings) => void;
  onLoadWorld: (worldId: string) => void;
  onResume: () => void;
  onSaveNow: () => void;
  onUpdateSettings: (settings: GameSettings) => void;
}

const SAMPLE_SEEDS = ['FALLOUT-111', 'CIUDAD-230', 'MONTANA-76', 'TUNDRA-81', 'ISLA-101', 'ATOMO-99'];

export class StartAndPauseMenus {
  private overlay: HTMLDivElement;

  constructor(private uiRoot: HTMLElement, private handlers: StartMenuHandlers) {
    this.overlay = document.createElement('div');
    this.overlay.className =
      'fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/88 backdrop-blur-sm p-3 pointer-events-auto';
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

  public async showStartMenu(current: GameSettings) {
    const draft: GameSettings = { ...current };
    let worlds: WorldMeta[] = await worldStorage.listWorlds();
    let worldName = `Mi Mundo ${worlds.length + 1}`;
    let view: 'list' | 'create' = worlds.length > 0 ? 'list' : 'create';
    let confirmDeleteId: string | null = null;

    const render = () => {
      if (view === 'list') {
        this.show(`
          <div class="bg-slate-900/95 border-2 border-cyan-400/40 rounded-3xl max-w-2xl w-full p-4 sm:p-5 shadow-2xl max-h-[94vh] flex flex-col">
            <div class="text-center mb-3 shrink-0">
              <div class="inline-block px-3 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[10px] font-bold mb-1">
                WINDOWS PC + ANDROID • MEGACIUDADES • FÍSICA DE DERRUMBE • VEHÍCULOS CON BLOQUES
              </div>
              <h1 class="text-3xl sm:text-4xl font-black tracking-tight bg-gradient-to-r from-amber-300 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
                ${FULL_TITLE}
              </h1>
            </div>

            <div class="flex items-center justify-between mb-2 shrink-0">
              <span class="text-xs font-black text-slate-300 uppercase">🌍 Mis Mundos (${worlds.length})</span>
              <button id="btn-go-create" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-400 hover:to-cyan-400 text-white font-black text-xs shadow">
                ＋ Crear Mundo Nuevo
              </button>
            </div>

            <div class="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[160px] max-h-[340px]">
              ${
                worlds.length === 0
                  ? `<div class="text-center py-10 text-slate-400 text-xs font-bold">Aún no tienes mundos creados. Toca "Crear Mundo Nuevo" para empezar.</div>`
                  : worlds
                      .map((w) => {
                        const dateStr = new Date(w.updatedAt).toLocaleDateString();
                        const isConfirm = confirmDeleteId === w.id;
                        return `
                          <div class="bg-slate-800/85 border border-slate-700 rounded-2xl p-3 flex items-center justify-between gap-2">
                            <div class="min-w-0 text-left">
                              <div class="font-black text-sm text-white truncate">${w.name}</div>
                              <div class="text-[11px] text-slate-300 font-bold truncate">
                                🌱 ${w.seedText} • ${w.mode === 'creativo' ? '✨ Creativo' : '❤️ Supervivencia'} • Día ${w.daysPlayed} • ${dateStr}
                              </div>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                              <button data-play-world="${w.id}" class="play-world-btn px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs">
                                ▶️ Jugar
                              </button>
                              ${
                                isConfirm
                                  ? `<button data-del-confirm="${w.id}" class="del-confirm-btn px-2.5 py-2 rounded-xl bg-red-600 text-white font-black text-xs">¿Borrar?</button>`
                                  : `<button data-del-world="${w.id}" title="Eliminar mundo" class="del-world-btn px-2.5 py-2 rounded-xl bg-slate-700 hover:bg-red-700 text-white font-bold text-xs">🗑️</button>`
                              }
                            </div>
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>
          </div>
        `);

        this.overlay.querySelector('#btn-go-create')?.addEventListener('click', () => {
          sfx.unlock();
          sfx.playButton();
          worldName = `Mi Mundo ${worlds.length + 1}`;
          view = 'create';
          render();
        });

        this.overlay.querySelectorAll<HTMLButtonElement>('.play-world-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            sfx.unlock();
            sfx.playButton();
            const id = btn.dataset.playWorld!;
            this.hide();
            this.handlers.onLoadWorld(id);
          });
        });

        this.overlay.querySelectorAll<HTMLButtonElement>('.del-world-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            sfx.playButton();
            confirmDeleteId = btn.dataset.delWorld!;
            render();
          });
        });

        this.overlay.querySelectorAll<HTMLButtonElement>('.del-confirm-btn').forEach((btn) => {
          btn.addEventListener('click', async () => {
            sfx.playBreak();
            const id = btn.dataset.delConfirm!;
            await worldStorage.deleteWorld(id);
            confirmDeleteId = null;
            worlds = await worldStorage.listWorlds();
            if (worlds.length === 0) view = 'create';
            render();
          });
        });
        return;
      }

      // CREATE NEW WORLD VIEW
      this.show(`
        <div class="bg-slate-900/95 border-2 border-cyan-400/40 rounded-3xl max-w-xl w-full p-4 sm:p-5 shadow-2xl max-h-[94vh] overflow-y-auto text-center">
          <div class="flex items-center justify-between mb-1">
            ${
              worlds.length > 0
                ? `<button id="btn-back-list" class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 font-bold text-xs">← Mis Mundos (${worlds.length})</button>`
                : '<span></span>'
            }
            <span class="px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[10px] font-bold">
              ${FULL_TITLE}
            </span>
          </div>

          <h1 class="text-2xl sm:text-3xl font-black tracking-tight bg-gradient-to-r from-amber-300 via-cyan-300 to-emerald-300 bg-clip-text text-transparent mb-3">
            ${FULL_TITLE} — Nuevo Mundo
          </h1>

          <!-- Nombre y Semilla -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3 text-left">
            <div>
              <div class="text-[11px] font-bold text-slate-400 uppercase mb-1">📝 Nombre del Mundo</div>
              <input id="world-name-input" type="text" maxlength="24" value="${worldName}" placeholder="Nombre..." class="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-600 text-white font-bold text-xs focus:outline-none focus:border-cyan-400" />
            </div>
            <div>
              <div class="text-[11px] font-bold text-slate-400 uppercase mb-1">🌱 Semilla (Seed)</div>
              <div class="flex gap-1.5">
                <input id="seed-input" type="text" maxlength="24" value="${draft.seedText}" placeholder="Semilla..." class="flex-1 px-2.5 py-2 rounded-xl bg-slate-800 border border-slate-600 text-white font-bold text-xs focus:outline-none focus:border-cyan-400" />
                <button id="btn-rand-seed" class="px-2.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shrink-0">🎲</button>
              </div>
            </div>
          </div>

          <!-- Modo de Juego -->
          <div class="mb-3 text-left">
            <div class="text-[11px] font-bold text-slate-400 uppercase mb-1">Modo de Juego</div>
            <div class="grid grid-cols-2 gap-2">
              ${(
                [
                  ['creativo', '✨ Creativo', 'Catálogo completo, vuelo hasta Y=400 y construcción libre'],
                  ['supervivencia', '❤️ Supervivencia', 'Dureza real al minar, hambre, cultivos y Mesa de Crafteo'],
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
                  <div class="text-[11px] opacity-85">${desc}</div>
                </button>`
                )
                .join('')}
            </div>
          </div>

          <!-- Dificultad -->
          <div class="mb-3 text-left">
            <div class="text-[11px] font-bold text-slate-400 uppercase mb-1">Dificultad</div>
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
          <div class="grid grid-cols-3 gap-2.5 bg-slate-800/70 border border-slate-700 rounded-2xl p-2.5 mb-4 text-left">
            <div>
              <div class="flex justify-between text-[11px] font-bold text-slate-300 mb-1">
                <span>👁️ Visión</span><span>${draft.renderDistance}ch</span>
              </div>
              <input id="sl-dist" type="range" min="3" max="5" step="1" value="${draft.renderDistance}" class="w-full accent-cyan-400" />
            </div>
            <div>
              <div class="flex justify-between text-[11px] font-bold text-slate-300 mb-1">
                <span>🔊 Sonido</span><span>${Math.round(draft.volume * 100)}%</span>
              </div>
              <input id="sl-vol" type="range" min="0" max="100" step="10" value="${Math.round(draft.volume * 100)}" class="w-full accent-emerald-400" />
            </div>
            <div>
              <div class="text-[11px] font-bold text-slate-300 mb-1">🌧️ Clima</div>
              <button id="btn-rain-mode" class="w-full py-1 rounded-lg bg-slate-700 text-white font-bold text-[11px]">
                ${draft.rainMode === 'auto' ? 'Dinámico' : draft.rainMode === 'on' ? 'Lluvia fija' : 'Despejado'}
              </button>
            </div>
          </div>

          <button id="btn-new-world" class="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-400 hover:to-cyan-400 text-white font-black text-sm shadow-lg">
            🌍 Crear Mundo Nuevo
          </button>
        </div>
      `);

      this.overlay.querySelector('#btn-back-list')?.addEventListener('click', () => {
        sfx.playButton();
        view = 'list';
        render();
      });

      this.overlay.querySelector<HTMLInputElement>('#world-name-input')?.addEventListener('input', (e) => {
        worldName = (e.currentTarget as HTMLInputElement).value;
      });

      this.overlay.querySelector<HTMLInputElement>('#seed-input')?.addEventListener('input', (e) => {
        draft.seedText = (e.currentTarget as HTMLInputElement).value;
      });

      this.overlay.querySelector('#btn-rand-seed')?.addEventListener('click', () => {
        sfx.unlock();
        sfx.playButton();
        const base = SAMPLE_SEEDS[Math.floor(Math.random() * SAMPLE_SEEDS.length)];
        draft.seedText = `${base}-${Math.floor(100 + Math.random() * 899)}`;
        render();
      });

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

      this.overlay.querySelector('#btn-rain-mode')?.addEventListener('click', () => {
        sfx.playButton();
        const order: Array<GameSettings['rainMode']> = ['auto', 'on', 'off'];
        draft.rainMode = order[(order.indexOf(draft.rainMode) + 1) % order.length];
        render();
      });

      this.overlay.querySelector('#btn-new-world')?.addEventListener('click', () => {
        sfx.unlock();
        sfx.playButton();
        this.hide();
        this.handlers.onStartNew(worldName.trim() || 'Mi Mundo', draft);
      });
    };

    render();
  }

  public showPauseMenu(current: GameSettings, currentWorldName: string) {
    const draft: GameSettings = { ...current };
    const render = () => {
      this.show(`
        <div class="bg-slate-900/95 border-2 border-slate-600 rounded-3xl max-w-md w-full p-5 shadow-2xl max-h-[92vh] overflow-y-auto">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h2 class="text-lg font-black text-white">⚙️ Pausa — ${FULL_TITLE}</h2>
              <div class="text-[11px] text-cyan-300 font-bold">🌍 ${currentWorldName} • Semilla: ${draft.seedText}</div>
            </div>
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
              <div class="flex items-center justify-between text-xs font-bold">
                <span>Clima / Lluvia:</span>
                <button id="pm-rain" class="px-3 py-1 rounded-lg bg-slate-700 text-white font-bold">
                  ${draft.rainMode === 'auto' ? '🌧️ Dinámica' : draft.rainMode === 'on' ? '🌧️ Lluvia ON' : '☀️ Lluvia OFF'}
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

            <div class="bg-slate-800/70 rounded-2xl p-2.5 border border-slate-700 text-[10px] text-slate-300 space-y-1">
              <div class="font-black text-cyan-300 uppercase">Controles PC (Mouse + Teclado)</div>
              <div><b>W A S D</b>: Moverse &bull; <b>Espacio</b>: Saltar / Volar &bull; <b>Z</b>: Agacharse / Bajar &bull; <b>Shift</b>: Correr</div>
              <div><b>Clic Izquierdo</b>: Poner / Interactuar &bull; <b>Clic Derecho</b>: Quitar / Picar bloques</div>
              <div><b>Mouse</b>: Mirar 360° &bull; <b>E / Tab</b>: Inventario &bull; <b>1–9 / Rueda</b>: Barra &bull; <b>R</b>: Rotar &bull; <b>Esc</b>: Pausa</div>
            </div>

            <button id="pm-main" class="w-full py-2.5 rounded-xl bg-slate-700 text-white font-bold text-xs">
              Volver a Lista de Mundos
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

      this.overlay.querySelector('#pm-rain')?.addEventListener('click', () => {
        sfx.playButton();
        const order: Array<GameSettings['rainMode']> = ['auto', 'on', 'off'];
        draft.rainMode = order[(order.indexOf(draft.rainMode) + 1) % order.length];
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
        void this.showStartMenu(draft);
      });
    };
    render();
  }
}
