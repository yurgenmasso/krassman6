import { KrassmanEngine } from '../engine/gameEngine';
import { sfx } from '../audio/sfx';

/**
 * Direct Touch Controls (Krassman 2.3.0 — NO dedicated Place/Break buttons!):
 * - Short Tap (< 220ms, drag < 10px): Place block / Interact (door, console, chest, crafting table, vehicle)
 * - Hold Steady (>= 150ms, drag < 10px): Break block/furniture with circular progress & Survival hardness!
 * - Drag (>= 10px): Smoothly rotate camera (cancels hold-to-break immediately!)
 */
export function bindTouchAndKeyboardControls(
  engine: KrassmanEngine,
  joystickZone: HTMLElement,
  joystickKnob: HTMLElement,
  lookZone: HTMLElement,
  onActionVisual?: () => void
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

  // Direct Touch Interaction: Tap = Place/Interact, Hold = Break, Drag = Look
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
    if (lookPointerId !== null) return;
    e.preventDefault();
    sfx.unlock();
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

  lookZone.addEventListener('pointermove', (e) => {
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
    if (e.pointerId !== lookPointerId) return;
    lookPointerId = null;
    const wasBreaking = isHoldingBreak;
    cancelHoldBreak();
    const elapsed = performance.now() - downTime;
    if (!wasBreaking && totalDrag < 10 && elapsed < 230 && !engine.paused) {
      engine.performUseOrPlace();
      onActionVisual?.();
    }
  };
  lookZone.addEventListener('pointerup', endLook);
  lookZone.addEventListener('pointercancel', endLook);

  // Desktop keyboard fallback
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
    engine.input.down = keys.has('ShiftLeft') || keys.has('KeyC');
    engine.input.sprint = keys.has('ControlLeft') || keys.has('KeyF');
    engine.input.nitro = keys.has('ShiftRight') || keys.has('KeyN');
  };

  window.addEventListener('keydown', (e) => {
    if (engine.paused) return;
    if (e.code === 'Space' && !e.repeat) engine.handleUpButtonTap();
    keys.add(e.code);
    if (e.code === 'KeyE') { engine.performUseOrPlace(); onActionVisual?.(); }
    if (e.code === 'KeyQ' && !e.repeat) engine.setMiningHold(true);
    if (e.code === 'KeyR' && !e.repeat) engine.rotatePlacement();
    if (e.code === 'KeyV') engine.toggleVehicleMount();
    if (e.code.startsWith('Digit')) {
      const n = Number(e.code.replace('Digit', '')) - 1;
      if (n >= 0 && n < 9) engine.selectHotbarSlot(n);
    }
    syncKeys();
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'KeyQ') engine.setMiningHold(false);
    syncKeys();
  });
}
