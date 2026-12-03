import { useEffect, useRef } from 'react'

/*
 * Entry transitions of the six halls (EF-06: six distinct transitions).
 * Each one covers the screen and reveals the hall in its own way, drawn on
 * a 2D canvas: `init(w, h)` prepares its state, `draw(ctx, p, w, h, state)`
 * paints progress p (0 → 1).
 */
const random = (min, max) => min + Math.random() * (max - min)
const easeOut = (t) => 1 - (1 - t) ** 3
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

const TRANSITIONS = {
  // Hall 01 — pixels and binary code dissolving from the centre.
  digital: {
    duration: 1500,
    init(w, h) {
      const cell = 26
      const cols = Math.ceil(w / cell)
      const rows = Math.ceil(h / cell)
      const cells = []
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const dx = (c + 0.5) / cols - 0.5
          const dy = (r + 0.5) / rows - 0.5
          const fromCentre = Math.min(1, Math.hypot(dx, dy * (h / w)) * 1.6)
          cells.push({ x: c * cell, y: r * cell, at: fromCentre * 0.65 + Math.random() * 0.3, bit: Math.random() < 0.5 ? '0' : '1' })
        }
      }
      return { cell, cells }
    },
    draw(ctx, p, w, h, { cell, cells }, { color, background }) {
      ctx.font = `600 ${cell * 0.55}px "Orbitron Variable", monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (const c of cells) {
        const left = c.at - p * 1.1
        if (left <= 0) continue
        if (left < 0.08) {
          ctx.fillStyle = color
          ctx.globalAlpha = left / 0.08
          ctx.fillRect(c.x + 1, c.y + 1, cell - 2, cell - 2)
          ctx.globalAlpha = 1
          ctx.fillStyle = '#f4f7ff'
          ctx.fillText(c.bit, c.x + cell / 2, c.y + cell / 2)
        } else {
          ctx.fillStyle = background
          ctx.fillRect(c.x, c.y, cell, cell)
        }
      }
    },
  },

  // Hall 02 — dropping out of hyperspace: star streaks slow down while a
  // window opens from the centre onto the hall.
  'space-travel': {
    duration: 1700,
    init(w, h) {
      return {
        stars: Array.from({ length: 260 }, () => ({ angle: random(0, Math.PI * 2), dist: random(0.05, 1), speed: random(0.6, 1.4) })),
        radius: Math.hypot(w, h) / 2,
      }
    },
    draw(ctx, p, w, h, { stars, radius }, { color, background }) {
      const cx = w / 2
      const cy = h / 2
      ctx.fillStyle = background
      ctx.fillRect(0, 0, w, h)
      const streak = (1 - p) ** 2 * 0.35 // long streaks at first, then dots
      ctx.lineCap = 'round'
      for (const s of stars) {
        const d = ((s.dist + p * s.speed * 1.5) % 1) * radius
        const len = streak * radius * s.speed
        ctx.strokeStyle = s.speed > 1.2 ? color : '#dff6ff'
        ctx.globalAlpha = 0.4 + 0.6 * (d / radius)
        ctx.lineWidth = 1 + (d / radius) * 1.5
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(s.angle) * d, cy + Math.sin(s.angle) * d)
        ctx.lineTo(cx + Math.cos(s.angle) * Math.max(0, d - len - 2), cy + Math.sin(s.angle) * Math.max(0, d - len - 2))
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      // The window onto the hall, with a glowing rim.
      const open = easeInOut(Math.min(1, Math.max(0, (p - 0.25) / 0.75))) * radius * 1.05
      if (open > 0) {
        ctx.globalCompositeOperation = 'destination-out'
        ctx.beginPath()
        ctx.arc(cx, cy, open, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalCompositeOperation = 'source-over'
        ctx.strokeStyle = color
        ctx.lineWidth = 3
        ctx.shadowColor = color
        ctx.shadowBlur = 24
        ctx.beginPath()
        ctx.arc(cx, cy, open, 0, Math.PI * 2)
        ctx.stroke()
        ctx.shadowBlur = 0
      }
    },
  },

  // Hall 03 — organic: living blobs grow from seeds and open the view,
  // with a bright green growth edge.
  organic: {
    duration: 1800,
    init(w, h) {
      const seeds = Array.from({ length: 9 }, (_, i) => ({
        x: i === 0 ? w / 2 : random(0, w),
        y: i === 0 ? h / 2 : random(0, h),
        delay: i === 0 ? 0 : random(0.05, 0.35),
        phase: random(0, Math.PI * 2),
        lobes: Math.floor(random(4, 8)),
      }))
      return { seeds, max: Math.hypot(w, h) * 0.75 }
    },
    draw(ctx, p, w, h, { seeds, max }, { color, background }) {
      ctx.fillStyle = background
      ctx.fillRect(0, 0, w, h)
      const blob = (s, r) => {
        ctx.beginPath()
        for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 48) {
          const wobble = 1 + 0.12 * Math.sin(a * s.lobes + s.phase + p * 4) + 0.05 * Math.sin(a * 11 + s.phase)
          const x = s.x + Math.cos(a) * r * wobble
          const y = s.y + Math.sin(a) * r * wobble
          if (a === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.closePath()
      }
      for (const s of seeds) {
        const t = Math.max(0, (p - s.delay) / (1 - s.delay))
        const r = easeOut(t) * max
        if (r <= 0) continue
        // Growth edge (bright green), then the opening itself.
        ctx.fillStyle = color
        ctx.globalAlpha = 0.85
        blob(s, r + 10)
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'destination-out'
        blob(s, r)
        ctx.fill()
        ctx.globalCompositeOperation = 'source-over'
      }
    },
  },

  // Hall 04 — holographic body scan: a glowing scan line sweeps down and
  // reveals the hall, over a hologram grid with flicker.
  holographic: {
    duration: 1600,
    init() {
      return {}
    },
    draw(ctx, p, w, h, _, { color, background }) {
      const y = easeInOut(p) * (h + 60) - 30
      if (y < h) {
        ctx.fillStyle = background
        ctx.fillRect(0, Math.max(0, y), w, h - Math.max(0, y))
        // Hologram grid + scanlines on the part still covered.
        ctx.strokeStyle = color
        ctx.globalAlpha = 0.12
        ctx.lineWidth = 1
        for (let x = 0; x < w; x += 32) {
          ctx.beginPath()
          ctx.moveTo(x, Math.max(0, y))
          ctx.lineTo(x, h)
          ctx.stroke()
        }
        for (let gy = Math.ceil(Math.max(0, y) / 32) * 32; gy < h; gy += 32) {
          ctx.beginPath()
          ctx.moveTo(0, gy)
          ctx.lineTo(w, gy)
          ctx.stroke()
        }
        ctx.globalAlpha = 1
      }
      // The scan line with its glow and an ECG-like pulse.
      const grad = ctx.createLinearGradient(0, y - 70, 0, y + 6)
      grad.addColorStop(0, 'transparent')
      grad.addColorStop(1, `${color}66`)
      ctx.fillStyle = grad
      ctx.fillRect(0, y - 70, w, 76)
      ctx.strokeStyle = '#ffe4f1'
      ctx.shadowColor = color
      ctx.shadowBlur = 18
      ctx.lineWidth = 2.5
      ctx.beginPath()
      for (let x = 0; x <= w; x += 6) {
        const local = (x / w) * 8 - p * 6
        const beat = Math.abs(((local % 1) + 1) % 1 - 0.5) < 0.04 ? -22 * Math.sin(local * 40) : 0
        if (x === 0) ctx.moveTo(x, y + beat)
        else ctx.lineTo(x, y + beat)
      }
      ctx.stroke()
      ctx.shadowBlur = 0
    },
  },

  // Hall 05 — mechanical: armoured doors with hazard stripes unlock (a
  // short jolt) and slide apart.
  mechanical: {
    duration: 1600,
    init() {
      return {}
    },
    draw(ctx, p, w, h, _, { color, background }) {
      const unlock = Math.min(1, p / 0.25)
      const jolt = unlock < 1 ? Math.sin(unlock * Math.PI * 6) * 3 * (1 - unlock) : 0
      const open = easeInOut(Math.max(0, (p - 0.25) / 0.75)) * (w / 2 + 20)
      const door = (x, side) => {
        ctx.save()
        ctx.translate(x + jolt * side, 0)
        ctx.fillStyle = background
        ctx.fillRect(0, 0, w / 2, h)
        // Panels and rivets
        ctx.strokeStyle = '#ffffff18'
        ctx.lineWidth = 2
        for (let y = 60; y < h; y += 120) ctx.strokeRect(24, y - 40, w / 2 - 48, 80)
        ctx.fillStyle = '#ffffff22'
        for (let y = 20; y < h; y += 40) {
          ctx.beginPath()
          ctx.arc(side > 0 ? 12 : w / 2 - 12, y, 3, 0, Math.PI * 2)
          ctx.fill()
        }
        // Hazard stripes on the meeting edge
        const edge = side > 0 ? w / 2 - 28 : 0
        ctx.save()
        ctx.beginPath()
        ctx.rect(edge, 0, 28, h)
        ctx.clip()
        for (let y = -40; y < h + 40; y += 28) {
          ctx.fillStyle = color
          ctx.beginPath()
          ctx.moveTo(edge, y)
          ctx.lineTo(edge + 28, y - 14)
          ctx.lineTo(edge + 28, y)
          ctx.lineTo(edge, y + 14)
          ctx.fill()
        }
        ctx.restore()
        ctx.restore()
      }
      door(-open, 1)
      door(w / 2 + open, -1)
      // Lock light: red while locked, then the hall colour.
      if (open < 10) {
        ctx.fillStyle = unlock < 1 ? '#ff4d4d' : color
        ctx.shadowColor = ctx.fillStyle
        ctx.shadowBlur = 20
        ctx.beginPath()
        ctx.arc(w / 2, h / 2, 9, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0
      }
    },
  },

  // Hall 06 — architectural: a skyline with lit windows covers the screen,
  // then its towers sink one after another to reveal the city hall.
  architectural: {
    duration: 1800,
    init(w, h) {
      const towers = []
      let x = 0
      while (x < w) {
        const width = random(34, 80)
        towers.push({ x, width, delay: random(0, 0.45), windows: Math.random() })
        x += width
      }
      return { towers, h }
    },
    draw(ctx, p, w, h, { towers }, { color, background }) {
      for (const tower of towers) {
        const t = Math.max(0, Math.min(1, (p - tower.delay) / 0.55))
        const top = easeInOut(t) * (h + 20) // the tower sinks
        if (top >= h) continue
        ctx.fillStyle = background
        ctx.fillRect(tower.x, top, tower.width + 1, h - top)
        ctx.fillStyle = color
        ctx.fillRect(tower.x, top, tower.width + 1, 2)
        // Lit windows
        for (let wy = top + 14; wy < h; wy += 18) {
          for (let wx = tower.x + 8; wx < tower.x + tower.width - 10; wx += 14) {
            if ((Math.sin(wx * 12.9 + wy * 7.3 + tower.windows * 50) + 1) / 2 > 0.55) {
              ctx.globalAlpha = 0.75
              ctx.fillRect(wx, wy, 6, 8)
            }
          }
        }
        ctx.globalAlpha = 1
      }
    },
  },
}

/**
 * Plays the hall's entry transition over the scene, then calls `onDone`.
 * Skipped with reduced motion.
 */
export function HallTransition({ type, color, background = '#04060d', reducedMotion, onDone }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const transition = TRANSITIONS[type] ?? TRANSITIONS.digital
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (reducedMotion || !ctx) {
      onDone()
      return undefined
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = window.innerWidth
    const h = window.innerHeight
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const state = transition.init(w, h)
    const colors = { color, background }
    let frame = 0
    const start = performance.now()

    const draw = (now) => {
      const p = Math.min(1, (now - start) / transition.duration)
      ctx.clearRect(0, 0, w, h)
      transition.draw(ctx, p, w, h, state, colors)
      if (p < 1) frame = requestAnimationFrame(draw)
      else {
        clearTimeout(fallback)
        onDone()
      }
    }
    frame = requestAnimationFrame(draw)
    // Safety net: if animation frames stall (busy phone, background tab), reveal the hall anyway.
    const fallback = setTimeout(onDone, transition.duration + 1500)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(fallback)
    }
  }, [type, color, background, reducedMotion, onDone])

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-40 h-full w-full" aria-hidden="true" />
}
