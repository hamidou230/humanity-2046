/** True if the browser can create a WebGL context (needed for the 3D museum). */
export function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch {
    return false
  }
}

/** True on phones/tablets (finger instead of mouse): shows the touch joystick. */
export function isTouchDevice() {
  return typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true
}
