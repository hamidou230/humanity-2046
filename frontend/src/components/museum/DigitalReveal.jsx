import { useEffect, useRef } from 'react'

const CELL = 26 // px
const DURATION = 1500 // ms

/**
 * Hall 01 entry transition, "digital": the screen is a wall of pixels and
 * binary code that dissolves cell by cell to reveal the hall, with a wave
 * of bright violet cells at the dissolving edge. Skipped with reduced motion.
 */
export function DigitalReveal({ color = '#8b5cf6', background = '#050318', reducedMotion, onDone }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (reducedMotion || !ctx) {
      onDone()
      return undefined
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = window.innerWidth
    const height = window.innerHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const cols = Math.ceil(width / CELL)
    const rows = Math.ceil(height / CELL)
    // Each cell disappears at its own moment: centre first, with noise.
    const cells = []
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const dx = (c + 0.5) / cols - 0.5
        const dy = (r + 0.5) / rows - 0.5
        const fromCentre = Math.min(1, Math.hypot(dx, dy * (height / width)) * 1.6)
        cells.push({ x: c * CELL, y: r * CELL, at: fromCentre * 0.65 + Math.random() * 0.3, bit: Math.random() < 0.5 ? '0' : '1' })
      }
    }

    ctx.font = `600 ${CELL * 0.55}px "Orbitron Variable", monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    let frame = 0
    const start = performance.now()

    const draw = (now) => {
      const p = Math.min(1, (now - start) / DURATION)
      ctx.clearRect(0, 0, width, height)
      for (const cell of cells) {
        const left = cell.at - p * 1.1 // > 0: still covering the hall
        if (left <= 0) continue
        if (left < 0.08) {
          // Dissolving edge: bright pixels and code.
          ctx.fillStyle = color
          ctx.globalAlpha = left / 0.08
          ctx.fillRect(cell.x + 1, cell.y + 1, CELL - 2, CELL - 2)
          ctx.globalAlpha = 1
          ctx.fillStyle = '#f4f7ff'
          ctx.fillText(cell.bit, cell.x + CELL / 2, cell.y + CELL / 2)
        } else {
          ctx.fillStyle = background
          ctx.fillRect(cell.x, cell.y, CELL, CELL)
          if (Math.random() < 0.04) {
            ctx.fillStyle = `${color}99`
            ctx.fillText(cell.bit, cell.x + CELL / 2, cell.y + CELL / 2)
          }
        }
      }
      if (p < 1) frame = requestAnimationFrame(draw)
      else onDone()
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [color, background, reducedMotion, onDone])

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-40 h-full w-full" aria-hidden="true" />
}
