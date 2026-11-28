import { EngineSnapshot, KrassmanEngine } from '../engine/gameEngine';
import { bindTouchAndKeyboardControls } from './touchControls';
import { sfx } from '../audio/sfx';

export interface HudCallbacks {
  onOpenWeather: () => void;
  onOpenIdeas: () => void;
  onOpenPause: () => void;
  onOpenInventory: () => void;
}

export class CraftsmanHUD {
  private root: HTMLDivElement;
  private flashOverlay: HTMLDivElement;
  private toastBox: HTMLDivElement;

  private coordsEl!: HTMLElement;
  private daysEl!: HTMLElement;
  private statusEl!: HTMLElement;
  private weatherBtn!: HTMLButtonElement;
  private hotbarSlotsEl!: HTMLElement;
  private firstPersonHand!: HTMLElement;
  private crosshairEl!: HTMLElement;
  private placeBtn!: HTMLButtonElement;
  private breakBtn!: HTMLButtonElement;
  private sprintBtn!: HTMLButtonElement;
  private nitroBtn!: HTMLButtonElement;
  private mountBtn!: HTMLButtonElement;

  private lastHotbarKey = '';

  constructor(
    private uiRoot: HTMLElement,
    private engine: KrassmanEngine,
    private callbacks: HudCallbacks
  ) {
    this.flashOverlay = document.createElement('div');
    this.flashOverlay.className = 'fixed inset-0 pointer-events-none z-30 bg-amber-100 opacity-0';
    this.uiRoot.appendChild(this.flashOverlay);

    this.toastBox = document.createElement('div');
    this.toastBox.className =
      'fixed top-14 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1 pointer-events-none';
    this.uiRoot.appendChild(this.toastBox);

    this.root = document.createElement('div');
    this.root.className = 'fixed inset-0 pointer-events-none flex flex-col justify-between p-2 sm:p-3';
    this.root.innerHTML = this.buildTemplate();
    this.uiRoot.appendChild(this.root);

    this.cacheRefs();
    this.bindEvents();
  }

  private buildTemplate(): string {
    return `
      <!-- Right-side full-area camera swipe zone -->
      <div id="look-zone" class="fixed top-0 right-0 w-3/5 h-full pointer-events-auto z-0"></div>

      <!-- Minimalist Center Crosshair (+) -->
      <div id="crosshair" class="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10 text-white/90 text-xl font-bold pixel-text leading-none">
        +
      </div>

      <!-- TOP BAR: Craftsman 4 Minimalist Layout -->
      <div class="relative z-20 flex items-start justify-between pointer-events-none">
        <!-- Top-Left: Coordenadas & Días jugados -->
        <div class="pointer-events-none text-white text-xs sm:text-sm font-bold leading-snug pixel-text">
          <div id="hud-coords">Coordenadas: 28, 8, 32</div>
          <div id="hud-days">Días jugados: 1</div>
          <div id="hud-status" class="text-[11px] text-cyan-200 hidden"></div>
        </div>

        <!-- Top-Center: 3 Small Translucent Square Buttons -->
        <div class="pointer-events-auto flex items-center gap-1.5">
          <button id="btn-weather" title="Clima y Día/Noche" class="pixel-btn w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-base text-white">
            ☀️
          </button>
          <button id="btn-ideas" title="Ideas Creativas" class="pixel-btn w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-base text-white">
            💡
          </button>
          <button id="btn-pause" title="Pausa y Guardar" class="pixel-btn w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-base text-white">
            ⚙️
          </button>
        </div>

        <!-- Top-Right spacer to keep center buttons centered -->
        <div class="w-24 sm:w-36"></div>
      </div>

      <!-- First-Person Equipped Item Hand (bottom-right) -->
      <div id="fp-hand" class="fixed right-24 sm:right-32 bottom-16 sm:bottom-20 z-10 pointer-events-none transition-transform duration-100">
      </div>

      <!-- BOTTOM CONTROLS -->
      <div class="relative z-20 flex items-end justify-between gap-2 pointer-events-none">
        <!-- Left: Square Minimalist Semi-Transparent Virtual Joystick -->
        <div id="joystick-zone" class="pointer-events-auto w-24 h-24 sm:w-28 sm:h-28 bg-slate-900/35 border-2 border-white/35 flex items-center justify-center relative shrink-0">
          <div class="absolute inset-0 pointer-events-none flex items-center justify-center text-white/25 text-xs font-bold">
            <span class="absolute top-1">▲</span>
            <span class="absolute bottom-1">▼</span>
            <span class="absolute left-1.5">◀</span>
            <span class="absolute right-1.5">▶</span>
          </div>
          <div id="joystick-knob" class="w-10 h-10 bg-white/65 border-2 border-white/90 pointer-events-none shadow"></div>
        </div>

        <!-- Bottom-Center: 9-Slot Hotbar + "..." Inventory Button -->
        <div class="pointer-events-auto flex items-center gap-0.5 bg-slate-950/60 border-2 border-white/40 p-1 max-w-full overflow-x-auto scrollbar-none">
          <div id="hotbar-slots" class="flex items-center gap-0.5"></div>
          <button id="btn-open-inv" title="Inventario Completo" class="pixel-btn w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-white font-black text-sm shrink-0 ml-0.5">
            ...
          </button>
        </div>

        <!-- Right: 3 Pixel Square Movement Buttons + Discrete Action Controls -->
        <div class="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          <!-- Vehicle controls (shown only when driving or near vehicle) -->
          <div class="flex items-center gap-1.5">
            <button id="btn-nitro" class="hidden pixel-btn px-2.5 h-9 text-xs font-black text-amber-200 border-amber-300/70">
              🔥 NITRO
            </button>
            <button id="btn-mount" class="hidden pixel-btn px-2.5 h-9 text-xs font-black text-cyan-200 border-cyan-300/70">
              🚗 SUBIR
            </button>
          </div>

          <!-- Discrete Break & Place/Use buttons -->
          <div class="flex items-center gap-1.5">
            <button id="btn-break" title="Romper" class="pixel-btn w-11 h-9 flex items-center justify-center text-sm text-white">
              ⛏️
            </button>
            <button id="btn-place" title="Poner / Usar" class="pixel-btn w-11 h-9 flex items-center justify-center text-sm text-white">
              🧱
            </button>
          </div>

          <!-- 3 Square Pixel Controls: Subir/Saltar, Bajar/Agacharse, Correr (>>) -->
          <div class="flex items-center gap-1.5">
            <button id="btn-sprint" title="Correr (>>)" class="pixel-btn w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center text-white font-black text-sm">
              &gt;&gt;
            </button>
            <button id="btn-down" title="Bajar / Agacharse" class="pixel-btn w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center text-white font-black text-base">
              ▼
            </button>
            <button id="btn-up" title="Subir / Saltar (Doble toque = Volar)" class="pixel-btn w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center text-white font-black text-base">
              ▲
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private cacheRefs() {
    this.coordsEl = this.root.querySelector('#hud-coords')!;
    this.daysEl = this.root.querySelector('#hud-days')!;
    this.statusEl = this.root.querySelector('#hud-status')!;
    this.weatherBtn = this.root.querySelector('#btn-weather')!;
    this.hotbarSlotsEl = this.root.querySelector('#hotbar-slots')!;
    this.firstPersonHand = this.root.querySelector('#fp-hand')!;
    this.crosshairEl = this.root.querySelector('#crosshair')!;
    this.placeBtn = this.root.querySelector('#btn-place')!;
    this.breakBtn = this.root.querySelector('#btn-break')!;
    this.sprintBtn = this.root.querySelector('#btn-sprint')!;
    this.nitroBtn = this.root.querySelector('#btn-nitro')!;
    this.mountBtn = this.root.querySelector('#btn-mount')!;
  }

  private bindEvents() {
    const joyZone = this.root.querySelector<HTMLElement>('#joystick-zone')!;
    const joyKnob = this.root.querySelector<HTMLElement>('#joystick-knob')!;
    const lookZone = this.root.querySelector<HTMLElement>('#look-zone')!;
    bindTouchAndKeyboardControls(this.engine, joyZone, joyKnob, lookZone);

    this.weatherBtn.addEventListener('click', () => {
      sfx.unlock();
      sfx.playButton();
      this.callbacks.onOpenWeather();
    });

    this.root.querySelector('#btn-ideas')?.addEventListener('click', () => {
      sfx.unlock();
      sfx.playButton();
      this.callbacks.onOpenIdeas();
    });

    this.root.querySelector('#btn-pause')?.addEventListener('click', () => {
      sfx.unlock();
      sfx.playButton();
      this.callbacks.onOpenPause();
    });

    this.root.querySelector('#btn-open-inv')?.addEventListener('click', () => {
      sfx.unlock();
      sfx.playButton();
      this.callbacks.onOpenInventory();
    });

    this.placeBtn.addEventListener('click', () => {
      this.engine.performUseOrPlace();
      this.animateHandSwing();
    });

    this.breakBtn.addEventListener('click', () => {
      this.engine.performBreak();
      this.animateHandSwing();
    });

    this.mountBtn.addEventListener('click', () => {
      sfx.unlock();
      this.engine.toggleVehicleMount();
    });

    // Sprint toggle button (>>)
    this.sprintBtn.addEventListener('click', () => {
      sfx.unlock();
      sfx.playButton();
      this.engine.input.sprint = !this.engine.input.sprint;
      this.sprintBtn.style.background = this.engine.input.sprint ? 'rgba(56, 189, 248, 0.55)' : '';
    });

    const holdBtn = (el: HTMLElement, onDown: () => void, onUp: () => void) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        sfx.unlock();
        onDown();
      });
      const release = (e: Event) => {
        e.preventDefault();
        onUp();
      };
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('pointerleave', release);
    };

    const upBtn = this.root.querySelector<HTMLElement>('#btn-up')!;
    const downBtn = this.root.querySelector<HTMLElement>('#btn-down')!;

    holdBtn(
      upBtn,
      () => {
        this.engine.handleUpButtonTap();
        this.engine.input.up = true;
      },
      () => {
        this.engine.input.up = false;
      }
    );

    holdBtn(
      downBtn,
      () => {
        this.engine.input.down = true;
      },
      () => {
        this.engine.input.down = false;
      }
    );

    holdBtn(
      this.nitroBtn,
      () => {
        this.engine.input.nitro = true;
      },
      () => {
        this.engine.input.nitro = false;
      }
    );
  }

  private animateHandSwing() {
    this.firstPersonHand.style.transform = 'translate(-8px, -10px) rotate(-14deg)';
    setTimeout(() => {
      this.firstPersonHand.style.transform = 'translate(0px, 0px) rotate(0deg)';
    }, 110);
  }

  public showToast(msg: string) {
    const el = document.createElement('div');
    el.className =
      'px-3 py-1 bg-slate-950/80 border border-white/35 text-white text-xs font-bold pixel-text transition-opacity duration-300';
    el.textContent = msg;
    this.toastBox.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 2500);
  }

  public update(snap: EngineSnapshot) {
    this.coordsEl.textContent = `Coordenadas: ${snap.coords.x}, ${snap.coords.y}, ${snap.coords.z}`;
    this.daysEl.textContent = `Días jugados: ${snap.daysPlayed}`;

    if (snap.flying) {
      this.statusEl.textContent = '🪽 Volando (doble toque ▲ para bajar)';
      this.statusEl.classList.remove('hidden');
    } else if (snap.inWater) {
      this.statusEl.textContent = '🏊 Nadando (mantén ▲ para subir/salir)';
      this.statusEl.classList.remove('hidden');
    } else {
      this.statusEl.classList.add('hidden');
    }

    this.weatherBtn.textContent = snap.rainEnabled ? '🌧️' : snap.isNight ? '🌙' : '☀️';
    this.flashOverlay.style.opacity = String(snap.screenFlashAlpha);

    // Vehicle context UI
    const inVeh = snap.activeVehicle;
    this.crosshairEl.classList.toggle('hidden', !!inVeh);
    this.firstPersonHand.classList.toggle('hidden', !!inVeh);
    this.placeBtn.classList.toggle('hidden', !!inVeh);
    this.breakBtn.classList.toggle('hidden', !!inVeh);

    if (inVeh) {
      this.mountBtn.classList.remove('hidden');
      this.mountBtn.textContent = '🚪 BAJAR';
      this.nitroBtn.classList.toggle('hidden', !inVeh.meta.hasNitro);
    } else {
      this.nitroBtn.classList.add('hidden');
      if (snap.nearVehicle) {
        this.mountBtn.classList.remove('hidden');
        this.mountBtn.textContent = `${snap.nearVehicle.meta.icon} SUBIR`;
      } else {
        this.mountBtn.classList.add('hidden');
      }
    }

    const key = `${snap.activeSlot}|${snap.hotbar.map((h) => `${h.kind}:${h.id}:${h.name}`).join(',')}|${this.engine.customBlocks.length}`;
    if (key !== this.lastHotbarKey) {
      this.lastHotbarKey = key;
      this.renderHotbar(snap);
      this.renderFirstPersonHand(snap);
    }
  }

  private renderHotbar(snap: EngineSnapshot) {
    this.hotbarSlotsEl.innerHTML = '';
    snap.hotbar.forEach((item, idx) => {
      const active = idx === snap.activeSlot;
      const btn = document.createElement('button');
      btn.title = item.name;
      btn.className = `w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center shrink-0 transition-transform ${
        active
          ? 'bg-white/30 border-2 border-white scale-105'
          : 'bg-slate-900/55 border border-white/25'
      }`;

      if (item.kind === 'block' && item.blockId) {
        const preview = this.engine.atlas.tilePreviews.get(item.blockId);
        btn.innerHTML = preview
          ? `<img src="${preview}" class="w-6 h-6 sm:w-7 sm:h-7" style="image-rendering:pixelated" alt="${item.name}" />`
          : `<span class="text-base">${item.icon}</span>`;
      } else {
        btn.innerHTML = `<span class="text-lg leading-none">${item.icon}</span>`;
      }

      btn.addEventListener('click', () => {
        sfx.unlock();
        sfx.playButton();
        this.engine.selectHotbarSlot(idx);
      });
      this.hotbarSlotsEl.appendChild(btn);
    });
  }

  private renderFirstPersonHand(snap: EngineSnapshot) {
    const item = snap.hotbar[snap.activeSlot];
    if (!item) {
      this.firstPersonHand.innerHTML = '';
      return;
    }

    if (item.kind === 'block' && item.blockId) {
      const preview = this.engine.atlas.tilePreviews.get(item.blockId);
      this.firstPersonHand.innerHTML = `
        <div class="relative w-14 h-14 sm:w-16 sm:h-16 rotate-6 drop-shadow-2xl">
          ${
            preview
              ? `<img src="${preview}" class="w-full h-full border-2 border-black/50 shadow-xl" style="image-rendering:pixelated" alt="${item.name}" />`
              : ''
          }
          <div class="text-[10px] text-center text-white font-bold pixel-text mt-0.5 truncate max-w-[72px]">${item.name}</div>
        </div>
      `;
    } else {
      this.firstPersonHand.innerHTML = `
        <div class="flex flex-col items-center rotate-6 drop-shadow-xl">
          <div class="w-12 h-12 sm:w-14 sm:h-14 bg-amber-900/40 border-2 border-white/40 flex items-center justify-center text-3xl">
            ${item.icon}
          </div>
          <div class="text-[10px] text-white font-bold pixel-text mt-0.5 truncate max-w-[78px]">${item.name}</div>
        </div>
      `;
    }
  }
}
