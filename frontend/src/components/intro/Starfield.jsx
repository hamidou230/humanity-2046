import { useEffect, useRef } from 'react'

const STAR_COUNT = 650
const DEPTH = 1000

function createStar() {
  return { x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: Math.random() * DEPTH }
}

/**
 * Full-screen 2D-canvas starfield flying towards the viewer. `state` is a
 * mutable object ({ speed }) so a GSAP timeline can drive it without React
 * renders: ~0.3 = drifting, 6+ = warp with light streaks.
 */
export function Starfield({ state, reducedMotion }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!ctx) return undefined // e.g. test environment without canvas

    const stars = Array.from({ length: STAR_COUNT }, createStar)
    let width = 0
    let height = 0
    let frame = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const project = (star, z) => {
      const scale = Math.max(width, height) / z
      return [width / 2 + star.x * scale * 260, height / 2 + star.y * scale * 260]
    }

    const draw = () => {
      const v = reducedMotion ? 0 : state.speed
      ctx.fillStyle = v > 3 ? 'rgba(4, 6, 13, 0.35)' : '#04060d'
      ctx.fillRect(0, 0, width, height)

      for (const star of stars) {
        const previousZ = star.z
        star.z -= v * 2.2
        if (star.z < 1) {
          Object.assign(star, createStar(), { z: DEPTH })
          continue
        }
        const [x, y] = project(star, star.z)
        if (x < -50 || x > width + 50 || y < -50 || y > height + 50) {
          Object.assign(star, createStar(), { z: DEPTH })
          continue
        }
        const closeness = 1 - star.z / DEPTH
        const alpha = Math.min(1, closeness * 1.4)
        const tint = star.x > 0.6 ? '139, 92, 246' : star.y > 0.7 ? '233, 185, 73' : '190, 240, 255'
        if (v > 1.5) {
          // Light streak from the previous position: the "warp" effect.
          const [px, py] = project(star, Math.min(previousZ + v * 6, DEPTH))
          ctx.strokeStyle = `rgba(${tint}, ${alpha})`
          ctx.lineWidth = 0.6 + closeness * 1.6
          ctx.beginPath()
          ctx.moveTo(px, py)
          ctx.lineTo(x, y)
          ctx.stroke()
        } else {
          ctx.fillStyle = `rgba(${tint}, ${alpha})`
          ctx.beginPath()
          ctx.arc(x, y, 0.4 + closeness * 1.6, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      if (!reducedMotion) frame = requestAnimationFrame(draw)
    }

    const onResize = () => {
      resize()
      if (reducedMotion) draw() // static sky: redraw once at the new size
    }
    resize()
    draw()
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize)
    }
  }, [state, reducedMotion])

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
}
