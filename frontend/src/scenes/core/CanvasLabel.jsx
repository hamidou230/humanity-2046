import { useEffect, useState } from 'react'
import { CanvasTexture, LinearFilter, SRGBColorSpace } from 'three'

/**
 * Text in the 3D world, drawn with the site's own web fonts on a 2D canvas.
 * The browser does the text shaping, so Arabic (joined letters, RTL) renders
 * correctly, and no font is downloaded from a CDN.
 *
 * Props: text, font (CSS font shorthand at 100px, e.g. '600 100px "Orbitron Variable"'),
 * color, height (world units), dir ('ltr' | 'rtl'), opacity, glow (blur radius in px).
 */
export function CanvasLabel({ text, font, color = '#f4f7ff', height = 0.4, dir = 'ltr', opacity = 1, glow = 0, ...props }) {
  const [label, setLabel] = useState(null)

  useEffect(() => {
    let cancelled = false
    let texture = null

    document.fonts
      .load(font, text)
      .catch(() => undefined) // fall back to whatever font is available
      .then(() => {
        if (cancelled) return
        const fontSize = 100
        const padding = glow ? 24 : 8
        const measure = document.createElement('canvas').getContext('2d')
        measure.font = font
        const width = Math.ceil(measure.measureText(text).width) + padding * 2
        const canvasHeight = Math.ceil(fontSize * 1.35) + padding * 2

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = canvasHeight
        const ctx = canvas.getContext('2d')
        ctx.font = font
        ctx.direction = dir
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = color
        if (glow) {
          ctx.shadowColor = color
          ctx.shadowBlur = glow
        }
        ctx.fillText(text, width / 2, canvasHeight / 2)

        texture = new CanvasTexture(canvas)
        texture.colorSpace = SRGBColorSpace
        texture.minFilter = LinearFilter
        texture.generateMipmaps = false
        setLabel({ texture, aspect: width / canvasHeight })
      })

    return () => {
      cancelled = true
      texture?.dispose()
    }
  }, [text, font, color, dir, glow])

  if (!label) return null
  const worldHeight = height * 1.35
  return (
    <mesh {...props}>
      <planeGeometry args={[worldHeight * label.aspect, worldHeight]} />
      <meshBasicMaterial map={label.texture} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
