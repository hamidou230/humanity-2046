import { useEffect } from 'react'
import { keyboardIsBusy, MOVEMENT_CODES } from './input'

/**
 * Attaches keyboard + drag-to-look listeners for the lifetime of a 3D space.
 * Drag-to-look (instead of pointer lock) works the same with a mouse, a
 * trackpad and a finger, and leaves the cursor free to click exhibits.
 *
 * @param input       object from createInputState()
 * @param surfaceRef  ref to the element that receives drags (the canvas wrapper)
 * @param onAction    called when the visitor presses E (enter / open)
 */
export function useInputListeners(input, surfaceRef, onAction) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (keyboardIsBusy(event)) return
      if (event.code === 'KeyE') {
        onAction?.()
        return
      }
      if (!MOVEMENT_CODES.has(event.code)) return
      // Arrow keys would otherwise scroll or move focus.
      if (event.code.startsWith('Arrow')) event.preventDefault()
      input.keys.add(event.code)
      input.moved = true
    }
    const onKeyUp = (event) => input.keys.delete(event.code)
    // Releasing keys when the tab loses focus avoids "stuck" movement.
    const onBlur = () => input.keys.clear()

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [input, onAction])

  useEffect(() => {
    const surface = surfaceRef.current
    if (!surface) return undefined
    let pointerId = null
    let last = null

    const onDown = (event) => {
      if (pointerId !== null) return
      pointerId = event.pointerId
      last = { x: event.clientX, y: event.clientY }
    }
    const onMove = (event) => {
      if (event.pointerId !== pointerId) return
      input.lookDelta.x += event.clientX - last.x
      input.lookDelta.y += event.clientY - last.y
      last = { x: event.clientX, y: event.clientY }
    }
    const onUp = (event) => {
      if (event.pointerId === pointerId) pointerId = null
    }

    surface.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      surface.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [input, surfaceRef])
}
