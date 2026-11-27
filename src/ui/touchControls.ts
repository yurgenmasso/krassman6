import { KrassmanEngine } from '../engine/gameEngine';

/**
 * Sets up responsive mobile touch controls (virtual left joystick + right-side camera drag)
 * plus keyboard & mouse fallback for desktop/emulator testing.
 */
export function bindTouchAndKeyboardControls(
  engine: KrassmanEngine,
  joystickZone: HTMLElement,
  joystickKnob: HTMLElement,
  lookZone: HTMLElement
) {
  let joyTouchId: number | null = null;
  let joyCenterX = 0;
  let joyCenterY = 0;
  const maxRadius = 42;

  const updateJoystick = (clientX: number, clientY: number) => {
    const dx = clientX - joyCenterX;
    const dy = clientY - joyCenterY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const nx = Math.cos(angle) * clamped;
    const ny = Math.sin(angle) * clamped;

    joystickKnob.style.transform = `translate(${nx}px, ${ny}px)`;
    engine.input.moveX = nx / maxRadius;
    engine.input.moveZ = ny / maxRadius;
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

  joystickZone.addEventListener('pointerup', (e) => {
    if (e.pointerId === joyTouchId) resetJoystick();
  });
  joystickZone.addEventListener('pointercancel', (e) => {
    if (e.pointerId === joyTouchId) resetJoystick();
  });

  // Right-side camera drag zone
  let lookPointerId: number | null = null;
  let lastX = 0;
  let lastY = 0;

  lookZone.addEventListener('pointerdown', (e) => {
    if (lookPointerId !== null) return;
    e.preventDefault();
    lookZone.setPointerCapture(e.pointerId);
    lookPointerId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  lookZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookPointerId) return;
    e.preventDefault();
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    engine.lookBy(dx, dy);
  });

  const endLook = (e: PointerEvent) => {
    if (e.pointerId === lookPointerId) {
      lookPointerId = null;
    }
  };
  lookZone.addEventListener('pointerup', endLook);
  lookZone.addEventListener('pointercancel', endLook);

  // Desktop keyboard fallback (WASD + Arrows + Space + Shift + E + Q)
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
    engine.input.jump = keys.has('Space');
    engine.input.flyUp = keys.has('Space') || keys.has('KeyR');
    engine.input.flyDown = keys.has('KeyF') || keys.has('ControlLeft');
    engine.input.nitro = keys.has('ShiftLeft') || keys.has('ShiftRight');
  };

  window.addEventListener('keydown', (e) => {
    if (engine.paused) return;
    keys.add(e.code);
    if (e.code === 'KeyE') engine.performPlaceAction();
    if (e.code === 'KeyQ') engine.performBreakAction();
    if (e.code === 'KeyV') engine.toggleVehicleMount();
    syncKeys();
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    syncKeys();
  });
}
