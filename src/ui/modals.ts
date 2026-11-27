import { Difficulty } from '../types';
import { getEra } from '../data/eras';
import { sfx } from '../audio/sfx';

export interface ModalHandlers {
  onStartNew: (diff: Difficulty) => void;
  onContinueSaved: () => void;
  onResume: () => void;
  onSaveNow: () => void;
  onChangeDifficulty: (diff: Difficulty) => void;
  onToggleFreePractice: (enabled: boolean) => void;
  onToggleMute: () => boolean;
  onContinueAfterVictory: () => void;
  onShowCurrentEraCard: () => void;
}

export class GameModals {
  private overlay: HTMLDivElement;

  constructor(private uiRoot: HTMLElement, private handlers: ModalHandlers) {
    this.overlay = document.createElement('div');
    this.overlay.className =
      'fixed inset-0 z-40 hidden items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 pointer-events-auto';
    this.uiRoot.appendChild(this.overlay);
  }

  public hide() {
    this.overlay.classList.add('hidden');
    this.overlay.classList.remove('flex');
    this.overlay.innerHTML = '';
  }

  private showHtml(html: string) {
    this.overlay.innerHTML = html;
    this.overlay.classList.remove('hidden');
    this.overlay.classList.add('flex');
  }

  public showMainMenu(hasSave: boolean, currentDiff: Difficulty) {
    let selectedDiff: Difficulty = currentDiff;
    this.showHtml(`
      <div class="glass-panel rounded-3xl max-w-xl w-full p-5 sm:p-6 shadow-2xl border border-cyan-400/30 text-center max-h-[94vh] overflow-y-auto">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-bold mb-2">
          🧱 CONSTRUCCIÓN VOXEL + ⚔️ ESTRATEGIA POR 10 ERAS
        </div>
        <h1 class="text-3xl sm:text-4xl font-black tracking-tight bg-gradient-to-r from-amber-300 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
          KRASSMAN 6
        </h1>
        <p class="text-slate-300 text-xs sm:text-sm mt-1 mb-4">
          Construye tu ciudad bloque a bloque desde la Edad de Piedra hasta la Edad Genética, maneja barcos, Super Cars y aviones, y vence a la Base Roja.
        </p>

        <div class="mb-4">
          <div class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Dificultad de la IA Enemiga</div>
          <div class="grid grid-cols-3 gap-2">
            ${(['facil', 'normal', 'dificil'] as Difficulty[])
              .map(
                (d) => `
              <button data-diff="${d}" class="diff-btn touch-btn py-2.5 px-3 rounded-xl font-bold text-sm border ${
                  d === selectedDiff
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-800/90 text-slate-200 border-slate-600'
                }">
                ${d === 'facil' ? '🌱 Fácil' : d === 'normal' ? '⚔️ Normal' : '🔥 Difícil'}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="flex flex-col sm:flex-row gap-3 justify-center">
          ${
            hasSave
              ? `<button id="btn-continue-save" class="touch-btn flex-1 py-3.5 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-base shadow-lg">
                  ▶️ Continuar Partida
                </button>`
              : ''
          }
          <button id="btn-new-game" class="touch-btn flex-1 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-400 hover:to-cyan-400 text-white font-black text-base shadow-lg">
            🚀 Nueva Guerra
          </button>
        </div>
      </div>
    `);

    const diffButtons = this.overlay.querySelectorAll<HTMLButtonElement>('.diff-btn');
    diffButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.unlock();
        sfx.playButton();
        selectedDiff = btn.dataset.diff as Difficulty;
        diffButtons.forEach((b) => {
          const active = b.dataset.diff === selectedDiff;
          b.className = `diff-btn touch-btn py-2.5 px-3 rounded-xl font-bold text-sm border ${
            active
              ? 'bg-amber-500 text-slate-950 border-amber-300'
              : 'bg-slate-800/90 text-slate-200 border-slate-600'
          }`;
        });
      });
    });

    this.overlay.querySelector('#btn-new-game')?.addEventListener('click', () => {
      sfx.unlock();
      sfx.playButton();
      this.hide();
      this.handlers.onStartNew(selectedDiff);
    });

    this.overlay.querySelector('#btn-continue-save')?.addEventListener('click', () => {
      sfx.unlock();
      sfx.playButton();
      this.hide();
      this.handlers.onContinueSaved();
    });
  }

  public showEraCard(eraId: number, onClose?: () => void) {
    const era = getEra(eraId);
    const card = era.educationalCard;
    this.showHtml(`
      <div class="glass-panel rounded-3xl max-w-xl w-full p-5 shadow-2xl border-2 text-left max-h-[92vh] overflow-y-auto" style="border-color: ${era.badgeColor}">
        <div class="flex items-center justify-between gap-2 mb-2">
          <span class="px-3 py-1 rounded-full text-xs font-black uppercase text-white" style="background:${era.badgeColor}">
            ERA ${era.id} DE 10 • ${era.name}
          </span>
          <span class="text-xs font-semibold text-slate-300">📅 ${card.period}</span>
        </div>

        <h2 class="text-xl sm:text-2xl font-black text-white mb-2">${card.title}</h2>
        <p class="text-sm text-slate-200 leading-relaxed mb-3">${card.summary}</p>

        <div class="bg-amber-500/15 border border-amber-400/35 rounded-2xl p-3 mb-3">
          <div class="text-xs font-black text-amber-300 uppercase mb-0.5">💡 ¿Sabías que...?</div>
          <p class="text-xs sm:text-sm text-amber-100">${card.funFact}</p>
        </div>

        <div class="bg-slate-900/75 rounded-2xl p-3 mb-4 border border-slate-700">
          <div class="text-xs font-black text-cyan-300 uppercase mb-1.5">🔓 Desbloqueado en tu Inventario</div>
          <ul class="space-y-1 text-xs sm:text-sm text-slate-200">
            ${card.unlockedHighlights.map((h) => `<li class="flex items-start gap-2"><span>✨</span><span>${h}</span></li>`).join('')}
          </ul>
        </div>

        <button id="btn-close-era-card" class="touch-btn w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-black text-base shadow-lg">
          ¡Entendido! A Construir y Luchar
        </button>
      </div>
    `);

    this.overlay.querySelector('#btn-close-era-card')?.addEventListener('click', () => {
      sfx.playButton();
      this.hide();
      onClose?.();
    });
  }

  public showPauseMenu(opts: {
    difficulty: Difficulty;
    freePractice: boolean;
    muted: boolean;
    playerEra: number;
  }) {
    this.showHtml(`
      <div class="glass-panel rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-600 max-h-[92vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-xl font-black text-white">⚙️ Pausa — Krassman 6</h2>
          <span class="text-xs px-2.5 py-1 rounded-full bg-blue-600 font-bold">Era ${opts.playerEra}/10</span>
        </div>

        <div class="space-y-2.5 mb-4">
          <button id="btn-resume" class="touch-btn w-full py-3 rounded-xl bg-emerald-500 text-slate-950 font-black text-sm">
            ▶️ Continuar Jugando
          </button>

          <div class="grid grid-cols-2 gap-2">
            <button id="btn-save-now" class="touch-btn py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs">
              💾 Guardar Mundo
            </button>
            <button id="btn-toggle-mute" class="touch-btn py-2.5 rounded-xl bg-slate-700 text-white font-bold text-xs">
              ${opts.muted ? '🔇 Sonido: OFF' : '🔊 Sonido: ON'}
            </button>
          </div>

          <button id="btn-show-era" class="touch-btn w-full py-2.5 rounded-xl bg-indigo-600/90 text-white font-bold text-xs">
            📖 Ver Tarjeta Educativa (Era ${opts.playerEra})
          </button>

          <div class="bg-slate-900/80 rounded-2xl p-3 border border-slate-700">
            <div class="text-xs font-bold text-slate-300 mb-2">Dificultad de la IA</div>
            <div class="grid grid-cols-3 gap-1.5">
              ${(['facil', 'normal', 'dificil'] as Difficulty[])
                .map(
                  (d) => `
                <button data-pdiff="${d}" class="pdiff-btn touch-btn py-2 rounded-lg text-xs font-bold ${
                    opts.difficulty === d ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }">
                  ${d === 'facil' ? 'Fácil' : d === 'normal' ? 'Normal' : 'Difícil'}
                </button>`
                )
                .join('')}
            </div>
          </div>

          <div class="bg-amber-950/40 rounded-2xl p-3 border border-amber-500/40">
            <div class="flex items-center justify-between gap-2">
              <div>
                <div class="text-xs font-black text-amber-300">👨‍👩‍👧 Modo Práctica Libre</div>
                <div class="text-[11px] text-amber-100/80">Desbloquea las 10 Eras y recursos (control parental).</div>
              </div>
              <button id="btn-free-practice" class="touch-btn px-3 py-2 rounded-xl text-xs font-black ${
                opts.freePractice ? 'bg-emerald-500 text-slate-950' : 'bg-amber-500 text-slate-950'
              }">
                ${opts.freePractice ? 'ACTIVO' : 'ACTIVAR'}
              </button>
            </div>
            <div id="parent-confirm-box" class="hidden mt-2.5 pt-2.5 border-t border-amber-500/30">
              <div class="text-xs text-amber-200 font-bold mb-1.5">Confirmación para padres: ¿Cuánto es 7 + 5?</div>
              <div class="flex gap-2">
                <button data-ans="10" class="parent-ans touch-btn flex-1 py-1.5 rounded-lg bg-slate-800 text-xs font-bold">10</button>
                <button data-ans="12" class="parent-ans touch-btn flex-1 py-1.5 rounded-lg bg-slate-800 text-xs font-bold">12</button>
                <button data-ans="14" class="parent-ans touch-btn flex-1 py-1.5 rounded-lg bg-slate-800 text-xs font-bold">14</button>
              </div>
            </div>
          </div>

          <button id="btn-restart-war" class="touch-btn w-full py-2.5 rounded-xl bg-rose-700/80 text-white font-bold text-xs">
            🔄 Reiniciar Nuevo Mundo
          </button>
        </div>
      </div>
    `);

    this.overlay.querySelector('#btn-resume')?.addEventListener('click', () => {
      sfx.playButton();
      this.hide();
      this.handlers.onResume();
    });

    this.overlay.querySelector('#btn-save-now')?.addEventListener('click', () => {
      sfx.playButton();
      this.handlers.onSaveNow();
    });

    this.overlay.querySelector('#btn-show-era')?.addEventListener('click', () => {
      sfx.playButton();
      this.handlers.onShowCurrentEraCard();
    });

    this.overlay.querySelector('#btn-toggle-mute')?.addEventListener('click', (e) => {
      const muted = this.handlers.onToggleMute();
      (e.currentTarget as HTMLButtonElement).textContent = muted ? '🔇 Sonido: OFF' : '🔊 Sonido: ON';
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('.pdiff-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.playButton();
        const d = btn.dataset.pdiff as Difficulty;
        this.handlers.onChangeDifficulty(d);
        this.showPauseMenu({ ...opts, difficulty: d });
      });
    });

    const freeBtn = this.overlay.querySelector('#btn-free-practice');
    const confirmBox = this.overlay.querySelector('#parent-confirm-box');
    freeBtn?.addEventListener('click', () => {
      sfx.playButton();
      if (opts.freePractice) {
        this.handlers.onToggleFreePractice(false);
        this.showPauseMenu({ ...opts, freePractice: false });
      } else {
        confirmBox?.classList.remove('hidden');
      }
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('.parent-ans').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.ans === '12') {
          sfx.playEraUp();
          this.handlers.onToggleFreePractice(true);
          this.showPauseMenu({ ...opts, freePractice: true });
        } else {
          sfx.playAlert();
          confirmBox?.classList.add('hidden');
        }
      });
    });

    this.overlay.querySelector('#btn-restart-war')?.addEventListener('click', () => {
      sfx.playButton();
      this.hide();
      this.handlers.onStartNew(opts.difficulty);
    });
  }

  public showWarResult(result: 'victory' | 'defeat', difficulty: Difficulty) {
    const isWin = result === 'victory';
    this.showHtml(`
      <div class="glass-panel rounded-3xl max-w-md w-full p-6 text-center shadow-2xl border-2 ${
        isWin ? 'border-emerald-400' : 'border-rose-500'
      }">
        <div class="text-5xl mb-2">${isWin ? '🏆' : '💥'}</div>
        <h2 class="text-2xl sm:text-3xl font-black ${isWin ? 'text-emerald-300' : 'text-rose-400'} mb-2">
          ${isWin ? '¡VICTORIA TOTAL!' : '¡BASE AZUL DESTRUIDA!'}
        </h2>
        <p class="text-sm text-slate-200 mb-5">
          ${
            isWin
              ? 'Destruiste el Centro de Mando de la Base Roja. Puedes seguir construyendo libremente tu imperio o comenzar una nueva guerra.'
              : 'La IA enemiga logró derribar tu Centro de Mando. ¡Refuerza tus torres y vuelve al ataque!'
          }
        </p>
        <div class="flex flex-col gap-2.5">
          ${
            isWin
              ? `<button id="btn-keep-building" class="touch-btn py-3 rounded-2xl bg-emerald-500 text-slate-950 font-black text-sm">
                  🧱 Seguir Construyendo
                </button>`
              : ''
          }
          <button id="btn-new-war" class="touch-btn py-3 rounded-2xl bg-blue-600 text-white font-black text-sm">
            ⚔️ Iniciar Nueva Guerra
          </button>
        </div>
      </div>
    `);

    this.overlay.querySelector('#btn-keep-building')?.addEventListener('click', () => {
      sfx.playButton();
      this.hide();
      this.handlers.onContinueAfterVictory();
    });

    this.overlay.querySelector('#btn-new-war')?.addEventListener('click', () => {
      sfx.playButton();
      this.hide();
      this.handlers.onStartNew(difficulty);
    });
  }
}
