import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import { AdditiveBlending } from 'three'
import { CanvasLabel } from '../core/CanvasLabel'
import { labelFont } from '../core/fonts'
import { neon } from '../core/neon'
import { isClick } from './shared'

const setCursor = (value) => {
  document.body.style.cursor = value
}

/** Stable phase per id, so the points do not all pulse together. */
const phaseOf = (id) => [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 7

/**
 * A clickable point of a centrepiece: a glowing bead inside a pulsing ring,
 * always facing the visitor, with a generous invisible hit sphere (phones).
 * When active, it grows and shows its title above it. `onTop`: drawn over
 * the centrepiece (for points inside a translucent hologram).
 */
export function Hotspot({ id, position, active, color, onHotspot, reducedMotion, size = 0.08, hitRadius = 0.32, title, lang, dir, labelHeight = 0.13, onTop = false }) {
  const ringRef = useRef(null)
  const beadRef = useRef(null)
  const phase = phaseOf(id)

  useFrame(({ clock }) => {
    const t = reducedMotion ? 0 : clock.elapsedTime * 2.4 + phase
    const pulse = 0.5 + 0.5 * Math.sin(t)
    const ring = ringRef.current
    ring.scale.setScalar((active ? 1.25 : 1) * (1 + pulse * 0.12))
    // Discreet at rest (below the bloom threshold), glowing when selected.
    ring.material.color.set(color).multiplyScalar(active ? 2.6 : 0.9 + pulse * 0.4)
    ring.material.opacity = active ? 0.95 : 0.35 + pulse * 0.25
    beadRef.current.scale.setScalar(active ? 1.5 : 1)
  })

  return (
    <group position={position}>
      <Billboard>
        <mesh ref={beadRef}>
          <circleGeometry args={[size * 0.45, 24]} />
          <meshBasicMaterial color={neon(active ? '#ffffff' : color, 3)} toneMapped={false} depthTest={!onTop} transparent />
        </mesh>
        <mesh ref={ringRef}>
          <ringGeometry args={[size * 0.86, size, 48]} />
          <meshBasicMaterial color={neon(color, 2.6)} transparent opacity={0.6} depthWrite={false} depthTest={!onTop} blending={AdditiveBlending} toneMapped={false} />
        </mesh>
        {active && title && (
          <CanvasLabel text={title} font={labelFont('display', lang)} dir={dir} height={labelHeight} glow={8} color="#ffffff" position={[0, size * 2.2 + labelHeight, 0]} renderOrder={10} />
        )}
      </Billboard>
      <mesh
        onClick={(event) => {
          if (!isClick(event)) return
          event.stopPropagation()
          onHotspot(id)
        }}
        onPointerOver={(event) => {
          event.stopPropagation()
          setCursor('pointer')
        }}
        onPointerOut={() => setCursor('')}
      >
        <sphereGeometry args={[hitRadius, 12, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

