import { useRef, useState } from 'react'

const SIZE = 112 // px, outer ring
const KNOB = 48

/**
 * On-screen joystick for touch devices: writes input.joystick (x right, y forward).
 * Only rendered on coarse pointers (phones/tablets).
 */
export function TouchJoystick({ input, label }) {
  const baseRef = useRef(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const pointerId = useRef(null)

  const update = (event) => {
    const rect = baseRef.current.getBoundingClientRect()
    const max = (SIZE - KNOB) / 2
    let dx = event.clientX - (rect.left + rect.width / 2)
    let dy = event.clientY - (rect.top + rect.height / 2)
    const length = Math.hypot(dx, dy)
    if (length > max) {
      dx = (dx / length) * max
      dy = (dy / length) * max
    }
    setKnob({ x: dx, y: dy })
    input.joystick.x = dx / max
    input.joystick.y = -dy / max
    input.moved = true
  }

  const release = () => {
    pointerId.current = null
    setKnob({ x: 0, y: 0 })
    input.joystick.x = 0
    input.joystick.y = 0
  }

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label={label}
      className="glass pointer-events-auto relative touch-none select-none rounded-full"
      style={{ width: SIZE, height: SIZE }}
      onPointerDown={(event) => {
        // Don't let the drag-to-look surface also receive this finger.
        event.stopPropagation()
        pointerId.current = event.pointerId
        event.currentTarget.setPointerCapture(event.pointerId)
        update(event)
      }}
      onPointerMove={(event) => event.pointerId === pointerId.current && update(event)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <span
        aria-hidden="true"
        className="absolute rounded-full border border-neon/70 bg-neon/25 shadow-[0_0_18px_rgb(46_230_255/0.5)]"
        style={{
          width: KNOB,
          height: KNOB,
          left: (SIZE - KNOB) / 2 + knob.x,
          top: (SIZE - KNOB) / 2 + knob.y,
        }}
      />
    </div>
  )
}
