import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, Shape } from 'three'
import { neon } from '../core/neon'

const HEX = 0.13 // segment circumradius

/** The 18 hexagonal segments: the two rings around the (empty) centre. */
function segments() {
  const cells = []
  for (let q = -2; q <= 2; q += 1) {
    for (let r = -2; r <= 2; r += 1) {
      const s = -q - r
      const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(s))
      if (ring === 0 || ring > 2) continue
      // Pointy-top layout, scaled with a small gap.
      cells.push([HEX * Math.sqrt(3) * (q + r / 2) * 1.04, HEX * 1.5 * r * 1.04])
    }
  }
  return cells
}

/**
 * James Webb (2021): the golden mirror of 18 hexagonal segments, its
 * secondary mirror on three struts, above the five-layer sunshield.
 */
export function WebbTelescope({ animate = true }) {
  const mirror = useRef(null)
  const cells = useMemo(() => segments(), [])
  const shield = useMemo(() => {
    const shape = new Shape()
    shape.moveTo(-0.8, 0)
    shape.lineTo(0, 0.38)
    shape.lineTo(0.8, 0)
    shape.lineTo(0, -0.38)
    shape.closePath()
    return shape
  }, [])
  useFrame(({ clock }) => {
    if (animate) mirror.current.rotation.x = -0.35 + Math.sin(clock.elapsedTime * 0.5) * 0.05
  })
  return (
    <group position-y={-0.15}>
      {/* Sunshield: five thin layers */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position-y={-0.35 + i * 0.035} rotation-x={-Math.PI / 2} scale={1 - i * 0.05}>
          <shapeGeometry args={[shield]} />
          <meshStandardMaterial color={i % 2 ? '#c4b5fd' : '#e2e8f0'} metalness={0.9} roughness={0.25} side={DoubleSide} emissive="#6d28d9" emissiveIntensity={0.15} />
        </mesh>
      ))}
      <mesh position-y={-0.2}>
        <boxGeometry args={[0.22, 0.12, 0.22]} />
        <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.5} />
      </mesh>
      {/* Primary mirror */}
      <group ref={mirror} position={[0, 0.3, 0]} rotation-x={-0.35}>
        {cells.map(([x, y]) => (
          <mesh key={`${x.toFixed(2)}${y.toFixed(2)}`} position={[x, y, 0]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[HEX, HEX, 0.025, 6]} />
            <meshStandardMaterial color="#f5c542" metalness={1} roughness={0.15} emissive="#b8860b" emissiveIntensity={0.35} />
          </mesh>
        ))}
        {/* Struts and secondary mirror */}
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2 + Math.PI / 2
          return (
            <mesh key={i} position={[Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0.3]} rotation={[Math.PI / 2 - Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]}>
              <cylinderGeometry args={[0.008, 0.008, 0.68, 6]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.3} />
            </mesh>
          )
        })}
        <mesh position-z={0.6} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.06, 0.06, 0.02, 6]} />
          <meshBasicMaterial color={neon('#ffd166', 2.2)} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}
