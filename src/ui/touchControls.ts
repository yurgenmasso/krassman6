import { KrassmanEngine } from '../engine/gameEngine';
import { sfx } from '../audio/sfx';

export interface ControlCallbacks {
  onActionVisual?: () => void;
  onToggleInventory?: () => void;
  onRequestPause?: () => void;
  isAnyModalOpen?: () => boolean;
}

/**
 * Automatic Platform Detection (Krassman 3.0.0):
 * - Returns true on Android/iOS touch devices (keeps mobile joystick & touch buttons intact)
 * - Returns false on PC/Windows/Electron/Desktop browsers (hides mobile touch controls for clean PC HUD)
 */
export function isMobileTouchPlatform(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const fine = window.matchMedia?.('(pointer: fine)').matches ?? false;
  return coarse && !fine;
}

/**
 * Unified Mobile Touch + PC Mouse/Keyboard Controls (Krassman 3.0.0):
 * - Mobile (Android): Direct touch (Tap = Place/Interact, Hold = Break, Drag = Look) + Virtual Joystick
 * - PC (Windows/Desktop):
 *   * W/A/S/D: Move | Space: Jump / Fly up (double-tap toggles flight in Creative) | Z: Crouch / Fly down | Shift: Sprint / Nitro
 *   * Mouse (Pointer Lock): Click game screen to lock cursor & 360° look; Esc unlocks & opens Pause
 *   * Right Click (button === 2): Break / Mine blocks (contextmenu disabled)
 *   * Left Click (button === 0): Place blocks / Use items / Interact
 *   * E or Tab: Toggle Inventory | Wheel or 1-9: Hotbar slot | R: Rotate | V: Mount/Dismount vehicle
 */
export function bindTouchAndKeyboardControls(
  engine: KrassmanEngine,
  joystickZone: HTMLElement,
  joystickKnob: HTMLElement,
  lookZone: HTMLElement,
  callbacks: ControlCallbacks = {}
) {
  let joyTouchId: number | null = null;
  let joyCenterX = 0;
  let joyCenterY = 0;
  const maxRadius = 38;

  const updateJoystick = (clientX: number, clientY: number) => {
    const dx = clientX - joyCenterX;
    const dy = clientY - joyCenterY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const nx = Math.cos(angle) * clamped;
    const ny = Math.sin(angle) * clamped;
    joystickKnob.style.transform = `translate(${nx}px, ${ny}px)`;
    const rx = nx / maxRadius;
    const rz = ny / maxRadius;
    engine.input.moveX = Math.abs(rx) < 0.08 ? 0 : rx;
    engine.input.moveZ = Math.abs(rz) < 0.08 ? 0 : rz;
  };

  const resetJoystick = () => {
    joyTouchId = null;
    joystickKnob.style.transform = 'translate(0px, 0px)';
    engine.input.moveX = 0;
    engine.input.moveZ = 0;
  };

  joystickZone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    joystickZone.setPointerCapture(e.pointerId);
    joyTouchId = e.pointerId;
    const rect = joystickZone.getBoundingClientRect();
    joyCenterX = rect.left + rect.width / 2;
    joyCenterY = rect.top + rect.height / 2;
    updateJoystick(e.clientX, e.clientY);
  });

  joystickZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyTouchId) return;
    e.preventDefault();
    updateJoystick(e.clientX, e.clientY);
  });

  joystickZone.addEventListener('pointerup', (e) => { if (e.pointerId === joyTouchId) resetJoystick(); });
  joystickZone.addEventListener('pointercancel', (e) => { if (e.pointerId === joyTouchId) resetJoystick(); });

  // Disable right-click context menu on the game canvas/look zone
  lookZone.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('contextmenu', (e) => {
    if (!engine.paused) e.preventDefault();
  });

  // Track Pointer Lock state for PC first-person camera
  let wasPointerLocked = false;
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === lookZone;
    if (wasPointerLocked && !locked && !engine.paused && !callbacks.isAnyModalOpen?.()) {
      engine.setMiningHold(false);
      callbacks.onRequestPause?.();
    }
    wasPointerLocked = locked;
  });

  // 360° Mouse Look when Pointer Lock is active
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === lookZone && !engine.paused) {
      engine.lookBy(e.movementX * 0.62, e.movementY * 0.62);
    }
  });

  // Direct Touch Interaction (Android/Touch) + PC Mouse Buttons (Left = Place/Use, Right = Break)
  let lookPointerId: number | null = null;
  let lastX = 0;
  let lastY = 0;
  let downTime = 0;
  let totalDrag = 0;
  let holdTimer: number | null = null;
  let isHoldingBreak = false;

  const cancelHoldBreak = () => {
    if (holdTimer !== null) {
      window.clearTimeout(holdTimer);
      holdTimer = null;
    }
    if (isHoldingBreak) {
      isHoldingBreak = false;
      engine.setMiningHold(false);
    }
  };

  lookZone.addEventListener('pointerdown', (e) => {
    sfx.unlock();

    // === PC MOUSE CONTROLS ===
    if (e.pointerType === 'mouse') {
      e.preventDefault();
      if (engine.paused) return;

      const isLocked = document.pointerLockElement === lookZone;
      if (!isLocked && lookZone.requestPointerLock) {
        try {
          lookZone.requestPointerLock();
        } catch {
          // Pointer lock may be unavailable in some embedded views; fallback still works
        }
      }

      if (e.button === 2) {
        // EXACT PC RULE: Right Click (button === 2) = Break / Remove blocks!
        if (engine.settings.mode === 'creativo') {
          engine.performBreak();
          callbacks.onActionVisual?.();
        }
        isHoldingBreak = true;
        engine.setMiningHold(true);
      } else if (e.button === 0) {
        // EXACT PC RULE: Left Click (button === 0) = Place blocks / Use / Interact!
        engine.performUseOrPlace();
        callbacks.onActionVisual?.();
      }
      return;
    }

    // === MOBILE TOUCH CONTROLS (preserved 100%) ===
    if (lookPointerId !== null) return;
    e.preventDefault();
    lookZone.setPointerCapture(e.pointerId);
    lookPointerId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    downTime = performance.now();
    totalDrag = 0;
    cancelHoldBreak();

    if (!engine.paused && !engine.activeVehicle) {
      holdTimer = window.setTimeout(() => {
        holdTimer = null;
        if (lookPointerId !== null && totalDrag < 10 && !engine.paused && !engine.activeVehicle) {
          isHoldingBreak = true;
          engine.setMiningHold(true);
        }
      }, 150);
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 2) {
      cancelHoldBreak();
    }
  });

  lookZone.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') return;
    if (e.pointerId !== lookPointerId) return;
    e.preventDefault();
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    totalDrag += Math.hypot(dx, dy);
    if (totalDrag >= 10) {
      cancelHoldBreak();
      engine.lookBy(dx, dy);
    }
  });

  const endLook = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    if (e.pointerId !== lookPointerId) return;
    lookPointerId = null;
    const wasBreaking = isHoldingBreak;
    cancelHoldBreak();
    const elapsed = performance.now() - downTime;
    if (!wasBreaking && totalDrag < 10 && elapsed < 230 && !engine.paused) {
      engine.performUseOrPlace();
      callbacks.onActionVisual?.();
    }
  };
  lookZone.addEventListener('pointerup', endLook);
  lookZone.addEventListener('pointercancel', endLook);

  // Mouse wheel switches hotbar slot (1-9)
  window.addEventListener(
    'wheel',
    (e) => {
      if (engine.paused) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      const next = ((engine.activeSlot + dir) % 9 + 9) % 9;
      engine.selectHotbarSlot(next);
    },
    { passive: true }
  );

  // PC Keyboard Controls
  const keys = new Set<string>();
  const syncKeys = () => {
    let mx = 0;
    let mz = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
    if (joyTouchId === null) {
      engine.input.moveX = mx;
      engine.input.moveZ = mz;
    }
    engine.input.up = keys.has('Space');
    engine.input.down = keys.has('KeyZ') || keys.has('KeyC');
    engine.input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('ControlLeft');
    engine.input.nitro = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyN');
  };

  window.addEventListener('keydown', (e) => {
    // Allow typing freely inside text/number inputs
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    // E or Tab toggles Inventory even when paused (if inventory is open)
    if ((e.code === 'KeyE' || e.code === 'Tab') && !e.repeat) {
      e.preventDefault();
      keys.clear();
      syncKeys();
      callbacks.onToggleInventory?.();
      return;
    }

    if (e.code === 'Escape' && !e.repeat) {
      if (!engine.paused && !callbacks.isAnyModalOpen?.()) {
        e.preventDefault();
        keys.clear();
        syncKeys();
        callbacks.onRequestPause?.();
      }
      return;
    }

    if (engine.paused) return;
    if (e.code === 'Space' && !e.repeat) engine.handleUpButtonTap();
    keys.add(e.code);
    if (e.code === 'KeyR' && !e.repeat) engine.rotatePlacement();
    if (e.code === 'KeyV' && !e.repeat) engine.toggleVehicleMount();
    if (e.code.startsWith('Digit')) {
      const n = Number(e.code.replace('Digit', '')) - 1;
      if (n >= 0 && n < 9) engine.selectHotbarSlot(n);
    }
    syncKeys();
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    syncKeys();
  });

  window.addEventListener('blur', () => {
    keys.clear();
    syncKeys();
    cancelHoldBreak();
  });
}
