import { SHOTGUN_CATALOG, STATUS_EFFECT_META } from '../data/catalog';
import { FULL_TITLE } from '../config/version';
import { EngineSnapshot, KrassmanEngine } from '../engine/gameEngine';
import { bindTouchAndKeyboardControls, isMobileTouchPlatform } from './touchControls';
import { getItemIconUrl } from './itemIcons';
import { sfx } from '../audio/sfx';

export interface HudCallbacks {
  onOpenPause: () => void;
  onOpenInventory: () => void;
  onToggleInventory: () => void;
  isAnyModalOpen: () => boolean;
}

export class GameHUD {
  private root: HTMLDivElement;
  private flashOverlay: HTMLDivElement;
  private effectBorderOverlay: HTMLDivElement;
  private toastBox: HTMLDivElement;

  private coordsEl!: HTMLElement;
  private metaEl!: HTMLElement;
  private survivalBarsEl!: HTMLElement;
  private hpBar!: HTMLElement;
  private hungerBar!: HTMLElement;
  private effectsBar!: HTMLElement;
  private hotbarSlotsEl!: HTMLElement;
  private firstPersonHand!: HTMLElement;
  private crosshairEl!: HTMLElement;
  private breakRingWrap!: HTMLElement;
  private breakRingCircle!: SVGCircleElement;
  private rotateBtn!: HTMLButtonElement;
  private sprintBtn!: HTMLButtonElement;
  private nitroBtn!: HTMLButtonElement;
  private dropNukeBtn!: HTMLButtonElement;
  private reloadNukeBtn!: HTMLButtonElement;
  private truckCargoBtn!: HTMLButtonElement;
  private passengersBtn!: HTMLButtonElement;
  private mountBtn!: HTMLButtonElement;
  private parkCustomBtn!: HTMLButtonElement;
  private fuelBadge!: HTMLElement;

  private lastHotbarKey = '';

  constructor(
    private uiRoot: HTMLElement,
    private engine: KrassmanEngine,
    private callbacks: HudCallbacks
  ) {
    this.effectBorderOverlay = document.createElement('div');
    this.effectBorderOverlay.className = 'fixed inset-0 pointer-events-none z-20 transition-all duration-300';
    this.uiRoot.appendChild(this.effectBorderOverlay);

    this.flashOverlay = document.createElement('div');
    this.flashOverlay.className = 'fixed inset-0 pointer-events-none z-30 bg-amber-100 opacity-0';
    this.uiRoot.appendChild(this.flashOverlay);

    this.toastBox = document.createElement('div');
    this.toastBox.className =
      'fixed top-16 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1 pointer-events-none';
    this.uiRoot.appendChild(this.toastBox);

    this.root = document.createElement('div');
    this.root.className = 'fixed inset-0 pointer-events-none flex flex-col justify-between p-2 sm:p-3';
    this.root.innerHTML = this.buildTemplate();
    this.uiRoot.appendChild(this.root);

    this.cacheRefs();
    this.bindEvents();
  }

  private buildTemplate(): string {
    const isMobile = isMobileTouchPlatform();
    const mobileOnlyClass = isMobile ? '' : 'hidden';
    return `
      <!-- Full-screen direct touch / PC Pointer Lock zone -->
      <div id="look-zone" class="fixed inset-0 pointer-events-auto z-0"></div>

      <!-- Crosshair + Circular Hold-to-Break Progress Ring -->
      <div id="crosshair" class="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10 flex items-center justify-center">
        <span class="text-white/90 text-xl font-bold pixel-text leading-none">+</span>
        <div id="break-ring-wrap" class="hidden absolute w-12 h-12 flex items-center justify-center">
          <svg class="w-12 h-12 -rotate-90" viewBox="0 0 44 44">
            <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(15,23,42,0.55)" stroke-width="4" />
            <circle id="break-ring-circle" cx="22" cy="22" r="18" fill="none" stroke="#facc15" stroke-width="4"
              stroke-dasharray="113.1" stroke-dashoffset="113.1" stroke-linecap="round" />
          </svg>
        </div>
      </div>

      <!-- TOP BAR -->
      <div class="relative z-20 flex items-start justify-between gap-2 pointer-events-none">
        <div class="pointer-events-none text-white text-xs font-bold leading-snug pixel-text">
          <div id="hud-coords">Coordenadas: 0, 15, 0</div>
          <div id="hud-meta" class="text-[11px] text-cyan-200">${FULL_TITLE} • Día 1</div>
          <div id="survival-bars" class="hidden mt-1.5 flex items-center gap-2">
            <div class="w-24 bg-slate-950/75 border border-white/30 h-3 relative overflow-hidden">
              <div id="hp-bar" class="h-full bg-rose-500 transition-all" style="width:100%"></div>
              <span class="absolute inset-0 text-[9px] leading-3 text-center font-black">Vida</span>
            </div>
            <div class="w-24 bg-slate-950/75 border border-white/30 h-3 relative overflow-hidden">
              <div id="hunger-bar" class="h-full bg-amber-500 transition-all" style="width:100%"></div>
              <span class="absolute inset-0 text-[9px] leading-3 text-center font-black">Hambre</span>
            </div>
          </div>
        </div>

        <div id="effects-bar" class="flex flex-wrap items-center justify-center gap-1.5 pointer-events-none"></div>

        <div class="pointer-events-auto flex items-center gap-1.5">
          <button id="btn-pause" title="Pausa y Ajustes (Esc)" class="hud-btn px-2.5 h-9 flex items-center justify-center text-xs font-black text-white">PAUSA</button>
        </div>
      </div>

      <!-- First-Person Equipped Hand -->
      <div id="fp-hand" class="fixed right-28 sm:right-44 bottom-24 sm:bottom-28 z-10 pointer-events-none transition-transform duration-100"></div>

      <!-- BOTTOM CONTROLS (Auto-hides virtual joystick & touch movement buttons on PC/Windows!) -->
      <div class="relative z-20 flex items-end ${isMobile ? 'justify-between' : 'justify-center'} gap-2 pointer-events-none">
        <!-- Square Virtual Joystick (Mobile Only) -->
        <div id="joystick-zone" class="${mobileOnlyClass} pointer-events-auto w-24 h-24 sm:w-28 sm:h-28 bg-slate-900/40 border-2 border-white/35 flex items-center justify-center relative shrink-0">
          <div class="absolute inset-0 pointer-events-none flex items-center justify-center text-white/25 text-xs font-bold">
            <span class="absolute top-1">▲</span>
            <span class="absolute bottom-1">▼</span>
            <span class="absolute left-1.5">◀</span>
            <span class="absolute right-1.5">▶</span>
          </div>
          <div id="joystick-knob" class="w-10 h-10 bg-white/65 border-2 border-white/90 pointer-events-none shadow"></div>
        </div>

        <!-- 9-Slot Hotbar + "..." Inventory Button (100% Emoji-Free Canvas Icons!) -->
        <div class="pointer-events-auto flex items-center gap-0.5 bg-slate-950/65 border-2 border-white/40 p-1 max-w-full overflow-x-auto scrollbar-none">
          <div id="hotbar-slots" class="flex items-center gap-0.5"></div>
          <button id="btn-open-inv" title="Inventario (E)" class="hud-btn w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-white font-black text-sm shrink-0 ml-0.5">...</button>
        </div>

        <!-- Right Controls (Contextual Vehicle/Rotate + Mobile Movement) -->
        <div class="${isMobile ? '' : 'fixed right-3 bottom-3'} pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          <div class="flex flex-wrap justify-end items-center gap-1.5 max-w-[260px]">
            <span id="fuel-badge" class="hidden px-2 py-1 bg-slate-950/80 border border-amber-400/60 text-amber-200 text-[11px] font-black">Combustible 100%</span>
            <button id="btn-truck-cargo" class="hidden hud-btn px-2.5 h-9 text-xs font-black text-amber-200 border-amber-400 bg-amber-900/60">BAÚL (50)</button>
            <button id="btn-passengers" class="hidden hud-btn px-2.5 h-9 text-xs font-black text-emerald-200 border-emerald-400 bg-emerald-900/60">PASAJEROS</button>
            <button id="btn-reload-nuke" class="hidden hud-btn px-2.5 h-9 text-xs font-black text-yellow-200 border-yellow-400 bg-yellow-900/60">RECARGAR BOMBA</button>
            <button id="btn-drop-nuke" class="hidden hud-btn px-2.5 h-9 text-xs font-black text-red-200 border-red-400 bg-red-900/60">SOLTAR BOMBA</button>
            <button id="btn-nitro" class="hidden hud-btn px-2.5 h-9 text-xs font-black text-amber-200 border-amber-300/70">TURBO</button>
            <button id="btn-park-custom" class="hidden hud-btn px-2.5 h-9 text-xs font-black text-emerald-200 border-emerald-400 bg-emerald-900/60">ESTACIONAR / VOLVER A BLOQUES</button>
            <button id="btn-mount" class="hidden hud-btn px-2.5 h-9 text-xs font-black text-cyan-200 border-cyan-300/70">SUBIR</button>
            <button id="btn-rotate" title="Rotar 90° (Tecla R)" class="hidden hud-btn px-2.5 h-9 flex items-center justify-center text-xs font-black text-amber-200 border-amber-300/80 bg-amber-900/50">↻ 0°</button>
          </div>

          <div id="mobile-move-btns" class="${mobileOnlyClass} flex items-center gap-1.5">
            <button id="btn-sprint" title="Correr (>>)" class="hud-btn w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center text-white font-black text-sm">&gt;&gt;</button>
            <button id="btn-down" title="Bajar / Agacharse" class="hud-btn w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center text-white font-black text-base">▼</button>
            <button id="btn-up" title="Subir / Saltar" class="hud-btn w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center text-white font-black text-base">▲</button>
          </div>
        </div>
      </div>
    `;
  }

  private cacheRefs() {
    this.coordsEl = this.root.querySelector('#hud-coords')!;
    this.metaEl = this.root.querySelector('#hud-meta')!;
    this.survivalBarsEl = this.root.querySelector('#survival-bars')!;
    this.hpBar = this.root.querySelector('#hp-bar')!;
    this.hungerBar = this.root.querySelector('#hunger-bar')!;
    this.effectsBar = this.root.querySelector('#effects-bar')!;
    this.hotbarSlotsEl = this.root.querySelector('#hotbar-slots')!;
    this.firstPersonHand = this.root.querySelector('#fp-hand')!;
    this.crosshairEl = this.root.querySelector('#crosshair')!;
    this.breakRingWrap = this.root.querySelector('#break-ring-wrap')!;
    this.breakRingCircle = this.root.querySelector('#break-ring-circle')!;
    this.rotateBtn = this.root.querySelector('#btn-rotate')!;
    this.sprintBtn = this.root.querySelector('#btn-sprint')!;
    this.nitroBtn = this.root.querySelector('#btn-nitro')!;
    this.dropNukeBtn = this.root.querySelector('#btn-drop-nuke')!;
    this.reloadNukeBtn = this.root.querySelector('#btn-reload-nuke')!;
    this.truckCargoBtn = this.root.querySelector('#btn-truck-cargo')!;
    this.passengersBtn = this.root.querySelector('#btn-passengers')!;
    this.mountBtn = this.root.querySelector('#btn-mount')!;
    this.parkCustomBtn = this.root.querySelector('#btn-park-custom')!;
    this.fuelBadge = this.root.querySelector('#fuel-badge')!;
  }

  private bindEvents() {
    const joyZone = this.root.querySelector<HTMLElement>('#joystick-zone')!;
    const joyKnob = this.root.querySelector<HTMLElement>('#joystick-knob')!;
    const lookZone = this.root.querySelector<HTMLElement>('#look-zone')!;
    bindTouchAndKeyboardControls(this.engine, joyZone, joyKnob, lookZone, {
      onActionVisual: () => this.animateHand(),
      onToggleInventory: () => this.callbacks.onToggleInventory(),
      onRequestPause: () => this.callbacks.onOpenPause(),
      isAnyModalOpen: () => this.callbacks.isAnyModalOpen(),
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

    this.rotateBtn.addEventListener('click', () => {
      sfx.unlock();
      this.engine.rotatePlacement();
    });

    this.dropNukeBtn.addEventListener('click', () => {
      sfx.unlock();
      this.engine.dropNuclearBombFromPlane();
    });

    this.reloadNukeBtn.addEventListener('click', () => {
      sfx.unlock();
      this.engine.reloadNuclearPlaneBomb();
    });

    this.truckCargoBtn.addEventListener('click', () => {
      sfx.unlock();
      this.engine.openNearestTruckCargo();
    });

    this.passengersBtn.addEventListener('click', () => {
      sfx.unlock();
      this.engine.toggleVehiclePassengers();
    });

    this.mountBtn.addEventListener('click', () => {
      sfx.unlock();
      this.engine.toggleVehicleMount();
    });

    this.parkCustomBtn.addEventListener('click', () => {
      sfx.unlock();
      this.engine.parkActiveCustomVehicle();
    });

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

    holdBtn(
      this.root.querySelector('#btn-up')!,
      () => {
        this.engine.handleUpButtonTap();
        this.engine.input.up = true;
      },
      () => (this.engine.input.up = false)
    );
    holdBtn(
      this.root.querySelector('#btn-down')!,
      () => (this.engine.input.down = true),
      () => (this.engine.input.down = false)
    );
    holdBtn(
      this.nitroBtn,
      () => (this.engine.input.nitro = true),
      () => (this.engine.input.nitro = false)
    );
  }

  public animateHand() {
    this.firstPersonHand.style.transform = 'translate(-8px, -10px) rotate(-14deg)';
    setTimeout(() => (this.firstPersonHand.style.transform = 'translate(0px, 0px) rotate(0deg)'), 105);
  }

  public showToast(msg: string) {
    const el = document.createElement('div');
    el.className =
      'px-3 py-1 bg-slate-950/85 border border-white/35 text-white text-xs font-bold pixel-text transition-opacity duration-300';
    el.textContent = msg;
    this.toastBox.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 2600);
  }

  public update(snap: EngineSnapshot) {
    this.coordsEl.textContent = `Coordenadas: ${snap.coords.x}, ${snap.coords.y}, ${snap.coords.z}`;
    const cycleTag = snap.isNight ? '🌙 Noche' : '☀️ Día';
    const rainTag = snap.raining ? ' • 🌧️ Lluvia' : '';
    const vaultTag = snap.insideSealedVault ? ' • 🛡️ Refugio Sellado' : '';
    const moveTag = snap.flying ? ' • 🪽 Volando' : snap.inLiquid ? ' • 🏊 Nadando' : '';
    this.metaEl.textContent = `${FULL_TITLE} • Día ${snap.daysPlayed} (${cycleTag}${rainTag}) • ${snap.biome.toUpperCase()}${vaultTag}${moveTag}`;

    // Circular Hold-to-Break Progress Ring
    if (snap.miningProgress > 0.01) {
      this.breakRingWrap.classList.remove('hidden');
      const circumference = 113.1;
      const offset = circumference * (1 - Math.max(0, Math.min(1, snap.miningProgress)));
      this.breakRingCircle.setAttribute('stroke-dashoffset', String(offset));
    } else {
      this.breakRingWrap.classList.add('hidden');
    }

    const isSurv = snap.settings.mode === 'supervivencia';
    this.survivalBarsEl.classList.toggle('hidden', !isSurv);
    if (isSurv) {
      this.hpBar.style.width = `${Math.max(0, Math.min(100, snap.health))}%`;
      this.hungerBar.style.width = `${Math.max(0, Math.min(100, snap.hunger))}%`;
    }

    if (snap.activeEffects.length > 0) {
      const topEff = STATUS_EFFECT_META[snap.activeEffects[0].id];
      this.effectBorderOverlay.style.boxShadow = `inset 0 0 42px 10px ${topEff.borderGlow}`;
      this.effectsBar.innerHTML = snap.activeEffects
        .map((e) => {
          const m = STATUS_EFFECT_META[e.id];
          const pct = Math.max(0, Math.min(100, (e.remaining / Math.max(0.1, e.duration)) * 100));
          return `
            <div class="bg-slate-950/85 border border-white/40 px-2 py-1 text-white text-[11px] font-bold flex items-center gap-1.5">
              <span>${m.icon} ${m.name}</span>
              <div class="w-10 h-1.5 bg-slate-700 overflow-hidden">
                <div class="h-full" style="width:${pct}%;background:${m.color}"></div>
              </div>
            </div>
          `;
        })
        .join('');
    } else {
      this.effectBorderOverlay.style.boxShadow = 'none';
      this.effectsBar.innerHTML = '';
    }

    this.flashOverlay.style.opacity = String(snap.screenFlashAlpha);

    const held = snap.hotbar[snap.activeSlot];
    const inVeh = snap.activeVehicle;
    const inCustom = snap.activeCustomVehicle;
    const focusVeh = inVeh || snap.nearVehicle;
    this.crosshairEl.classList.toggle('hidden', !!inVeh || !!inCustom);
    this.firstPersonHand.classList.toggle('hidden', !!inVeh || !!inCustom);

    const canRotate = !inVeh && !inCustom && (held?.kind === 'structure' || held?.kind === 'furniture');
    this.rotateBtn.classList.toggle('hidden', !canRotate);
    if (canRotate) {
      this.rotateBtn.textContent = `↻ ${snap.placementRotationDeg}°`;
    }

    // Park / Convert Custom Vehicle back to editable blocks button
    this.parkCustomBtn.classList.toggle('hidden', !inCustom && !snap.nearCustomVehicle);

    // Cargo Truck 50-stack Trunk button
    const hasCargo = !!focusVeh && !!focusVeh.meta.cargoSlots;
    this.truckCargoBtn.classList.toggle('hidden', !hasCargo);
    if (hasCargo && focusVeh) {
      this.truckCargoBtn.textContent = `📦 BAÚL (${focusVeh.cargo.length}/${focusVeh.meta.cargoSlots})`;
    }

    // Passenger boarding/disembarking button (Bus, Carro, Avión de Pasajeros, Camión)
    const hasSeats = !!focusVeh && focusVeh.meta.maxPassengers > 0;
    this.passengersBtn.classList.toggle('hidden', !hasSeats);
    if (hasSeats && focusVeh) {
      const pCount = focusVeh.passengerIds.length;
      this.passengersBtn.textContent =
        pCount > 0
          ? `👥 BAJAR (${pCount}/${focusVeh.meta.maxPassengers})`
          : `👥 SUBIR PASAJEROS (0/${focusVeh.meta.maxPassengers})`;
    }

    if (inCustom) {
      this.mountBtn.classList.remove('hidden');
      this.mountBtn.textContent = 'BAJAR';
      this.nitroBtn.classList.remove('hidden');
      this.dropNukeBtn.classList.add('hidden');
      this.reloadNukeBtn.classList.add('hidden');
      this.fuelBadge.classList.add('hidden');
    } else if (inVeh) {
      this.mountBtn.classList.remove('hidden');
      this.mountBtn.textContent = 'BAJAR';
      this.nitroBtn.classList.toggle('hidden', !inVeh.meta.hasNitro);
      this.fuelBadge.classList.toggle('hidden', !isSurv);
      this.fuelBadge.textContent = `Combustible ${Math.round(inVeh.fuel)}%`;

      if (inVeh.meta.canDropNuke) {
        this.dropNukeBtn.classList.toggle('hidden', inVeh.nukeAmmo <= 0);
        this.dropNukeBtn.textContent = `SOLTAR BOMBA (${inVeh.nukeAmmo}/1)`;
        this.reloadNukeBtn.classList.toggle('hidden', !(inVeh.nukeAmmo === 0 && snap.vehicleLanded));
      } else {
        this.dropNukeBtn.classList.add('hidden');
        this.reloadNukeBtn.classList.add('hidden');
      }
    } else {
      this.nitroBtn.classList.add('hidden');
      this.dropNukeBtn.classList.add('hidden');
      this.reloadNukeBtn.classList.add('hidden');
      this.fuelBadge.classList.add('hidden');
      if (snap.nearCustomVehicle) {
        this.mountBtn.classList.remove('hidden');
        this.mountBtn.textContent = 'CONDUCIR';
      } else if (snap.nearVehicle) {
        this.mountBtn.classList.remove('hidden');
        this.mountBtn.textContent = 'SUBIR';
      } else {
        this.mountBtn.classList.add('hidden');
      }
    }

    const key = `${snap.activeSlot}|${snap.linkedBombCount}|${snap.hotbar
      .map((h) => (h ? `${h.kind}:${h.id}:${h.count || ''}` : 'empty'))
      .join(',')}|${this.engine.customBlocks.length}`;
    if (key !== this.lastHotbarKey) {
      this.lastHotbarKey = key;
      this.renderHotbar(snap);
      this.renderHand(snap);
    }
  }

  private renderHotbar(snap: EngineSnapshot) {
    this.hotbarSlotsEl.innerHTML = '';
    snap.hotbar.forEach((item, idx) => {
      const active = idx === snap.activeSlot;
      const btn = document.createElement('button');
      btn.title = item ? item.name : 'Vacío';
      btn.className = `relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center shrink-0 transition-transform ${
        active ? 'bg-white/30 border-2 border-red-500 scale-105' : 'bg-slate-900/60 border border-white/25'
      }`;

      if (!item) {
        btn.innerHTML = '';
      } else {
        const iconUrl = getItemIconUrl(this.engine.atlas, item);
        btn.innerHTML = `<img src="${iconUrl}" class="w-7 h-7 sm:w-8 sm:h-8" style="image-rendering:pixelated" alt="${item.name}" />`;
      }

      if (item?.count && item.count > 1) {
        btn.innerHTML += `<span class="absolute bottom-0 right-0.5 text-[9px] font-black text-white pixel-text">${item.count}</span>`;
      }

      btn.addEventListener('click', () => {
        sfx.unlock();
        sfx.playButton();
        this.engine.selectHotbarSlot(idx);
      });
      this.hotbarSlotsEl.appendChild(btn);
    });
  }

  private renderHand(snap: EngineSnapshot) {
    const item = snap.hotbar[snap.activeSlot];
    if (!item) {
      this.firstPersonHand.innerHTML = '';
      return;
    }

    if (item.kind === 'tool' && item.id === 'detonador_nuclear') {
      this.firstPersonHand.innerHTML = `
        <div class="flex flex-col items-center rotate-6 drop-shadow-2xl">
          <div class="self-start ml-3 flex flex-col items-center">
            <div class="w-2.5 h-2.5 rounded-full bg-red-500 border border-red-200"></div>
            <div class="w-1 h-4 bg-slate-300"></div>
          </div>
          <div class="w-14 h-16 bg-slate-400 border-2 border-slate-800 relative flex items-center justify-center overflow-hidden shadow-xl">
            <div class="absolute inset-y-0 left-2 w-1.5 bg-slate-950"></div>
            <div class="absolute inset-y-0 left-6 w-1.5 bg-slate-950"></div>
            <div class="absolute inset-y-0 right-2 w-1.5 bg-slate-950"></div>
            <div class="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-orange-500 border border-black"></div>
            <div class="relative z-10 w-7 h-7 rounded-full bg-red-600 border-2 border-red-950 shadow-inner"></div>
          </div>
          <div class="text-[10px] text-white font-bold pixel-text mt-0.5">Detonador (${snap.linkedBombCount})</div>
        </div>
      `;
      return;
    }

    if (item.kind === 'tool' && item.id in SHOTGUN_CATALOG) {
      this.firstPersonHand.innerHTML = `
        <div class="flex flex-col items-center -rotate-12 drop-shadow-2xl">
          <div class="w-20 h-6 bg-slate-700 border-2 border-slate-950 flex items-center relative">
            <div class="w-7 h-5 bg-amber-800 border-r-2 border-slate-950"></div>
            <div class="w-12 h-2.5 bg-slate-400 ml-0.5"></div>
          </div>
          <div class="text-[10px] text-white font-bold pixel-text mt-1 truncate max-w-[90px]">${item.name}</div>
        </div>
      `;
      return;
    }

    if (item.kind === 'block' && item.blockId) {
      const iconUrl = getItemIconUrl(this.engine.atlas, item);
      this.firstPersonHand.innerHTML = `
        <div class="relative w-14 h-14 sm:w-16 sm:h-16 rotate-6 drop-shadow-2xl">
          <img src="${iconUrl}" class="w-full h-full drop-shadow-xl" style="image-rendering:pixelated" alt="${item.name}" />
          <div class="text-[10px] text-center text-white font-bold pixel-text mt-0.5 truncate max-w-[78px]">${item.name}</div>
        </div>
      `;
    } else {
      const iconUrl = getItemIconUrl(this.engine.atlas, item);
      this.firstPersonHand.innerHTML = `
        <div class="flex flex-col items-center rotate-6 drop-shadow-xl">
          <div class="w-12 h-12 sm:w-14 sm:h-14 bg-slate-900/55 border-2 border-white/40 flex items-center justify-center p-1">
            <img src="${iconUrl}" class="w-full h-full" style="image-rendering:pixelated" alt="${item.name}" />
          </div>
          <div class="text-[10px] text-white font-bold pixel-text mt-0.5 truncate max-w-[84px]">${item.name}</div>
        </div>
      `;
    }
  }
}
