import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CatmullRomCurve3, Vector3 } from 'three'
import { seeded } from '../halls/shared'

/**
 * The Ocean Cleanup (2013): a U-shaped floating barrier towed by two
 * ships, gathering plastic debris on a patch of ocean.
 */
export function OceanBarrier({ animate = true }) {
  const barrier = useRef(null)
  const debris = useRef(null)
  const curve = useMemo(() => {
    const points = []
    for (let i = 0; i <= 16; i += 1) {
      const a = Math.PI * (i / 16)
      points.push(new Vector3(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.42 - 0.1))
    }
    return new CatmullRomCurve3(points)
  }, [])
  const bits = useMemo(() => {
    const random = seeded(12)
    const colors = ['#f87171', '#facc15', '#60a5fa', '#f1f5f9', '#a3e635']
    return Array.from({ length: 22 }, () => ({
      x: (random() - 0.5) * 0.9,
      z: random() * 0.35 - 0.05,
      s: 0.025 + random() * 0.035,
      c: colors[Math.floor(random() * colors.length)],
      r: random() * 3,
    }))
  }, [])
  useFrame(({ clock }) => {
    if (!animate) return
    const t = clock.elapsedTime
    barrier.current.position.y = Math.sin(t * 1.4) * 0.012
    debris.current.position.z = -((t * 0.04) % 0.12)
  })
  return (
    <group position-y={-0.2}>
      {/* Ocean */}
      <mesh position-y={-0.04}>
        <cylinderGeometry args={[0.85, 0.85, 0.08, 48]} />
        <meshStandardMaterial color="#0e4f7a" roughness={0.15} metalness={0.3} transparent opacity={0.9} emissive="#0b3550" emissiveIntensity={0.5} />
      </mesh>
      <group ref={barrier}>
        <mesh>
          <tubeGeometry args={[curve, 64, 0.025, 8, false]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.4} emissive="#b45309" emissiveIntensity={0.3} />
        </mesh>
        {/* Screen hanging under the floater */}
        <mesh position-y={-0.03}>
          <tubeGeometry args={[curve, 64, 0.008, 4, false]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>
        {/* Two towing ships */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.62, 0.03, -0.32]}>
            <mesh>
              <boxGeometry args={[0.1, 0.05, 0.24]} />
              <meshStandardMaterial color="#e5e7eb" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.05, 0.03]}>
              <boxGeometry args={[0.07, 0.05, 0.08]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Plastic debris gathered in the U */}
      <group ref={debris}>
        {bits.map((b, i) => (
          <mesh key={i} position={[b.x * (0.55 + b.z), 0.01, b.z]} rotation={[b.r, b.r * 2, 0]}>
            <boxGeometry args={[b.s, b.s * 0.4, b.s * 0.7]} />
            <meshStandardMaterial color={b.c} roughness={0.6} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
