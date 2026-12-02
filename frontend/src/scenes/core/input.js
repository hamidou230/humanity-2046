/**
 * Shared, mutable input state for first-person movement.
 * Written by DOM listeners (keyboard, drag, touch joystick) and read every
 * frame by <FirstPersonRig>. A plain object (not React state) so 60 updates
 * per second never trigger re-renders.
 */
export function createInputState() {
  return {
    keys: new Set(),
    joystick: { x: 0, y: 0 }, // touch joystick, each axis in [-1, 1]
    lookDelta: { x: 0, y: 0 }, // accumulated drag in pixels, consumed each frame
    moved: false, // becomes true on the first movement (hides the help hint)
  }
}

// Physical key positions (event.code), so ZQSD on AZERTY = WASD on QWERTY.
const FORWARD = ['KeyW', 'ArrowUp']
const BACKWARD = ['KeyS', 'ArrowDown']
const LEFT = ['KeyA'] // "Q" on an AZERTY keyboard
const RIGHT = ['KeyD']
const TURN_LEFT = ['ArrowLeft']
const TURN_RIGHT = ['ArrowRight']
export const MOVEMENT_CODES = new Set([...FORWARD, ...BACKWARD, ...LEFT, ...RIGHT, ...TURN_LEFT, ...TURN_RIGHT, 'ShiftLeft', 'ShiftRight'])

const any = (keys, codes) => codes.some((code) => keys.has(code))

/** Reads the input state as axes: forward/strafe/turn in [-1, 1], plus run. */
export function readAxes(input) {
  const { keys, joystick } = input
  const forward = (any(keys, FORWARD) ? 1 : 0) - (any(keys, BACKWARD) ? 1 : 0) + joystick.y
  const strafe = (any(keys, RIGHT) ? 1 : 0) - (any(keys, LEFT) ? 1 : 0) + joystick.x
  const turn = (any(keys, TURN_LEFT) ? 1 : 0) - (any(keys, TURN_RIGHT) ? 1 : 0)
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight')
  return { forward, strafe, turn, run }
}

/** True when keyboard events should not move the player (typing, dialog open). */
export function keyboardIsBusy(event) {
  const target = event.target
  if (target?.closest?.('input, textarea, select, [contenteditable="true"]')) return true
  return Boolean(document.querySelector('[aria-modal="true"]'))
}
