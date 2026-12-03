import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BackSide } from 'three'
import { neon } from '../core/neon'
import { seeded } from '../halls/shared'

/**
 * Helios City (fiction, 2046): an imagined energy-autonomous city under a
 * light dome — solar roofs, wind trees, and a ring of shared energy.
 */
export function HeliosCity({ animate = true }) {
  const flow = useRef(null)
  const rotors = useRef([])
  const buildings = useMemo(() => {
    const random = seeded(46)
    const list = []
    while (list.length < 16) {
      const x = (random() - 0.5) * 1.1
      const z = (random() - 0.5) * 1.1
      if (Math.hypot(x, z) > 0.55 || Math.hypot(x, z) < 0.12) continue
      list.push({ x, z, h: 0.12 + random() * 0.4, w: 0.08 + random() * 0.07 })
    }
    return list
  }, [])
  useFrame((_, delta) => {
    if (!animate) return
    flow.current.rotation.y += delta * 0.8
    rotors.current.forEach((r) => r && (r.rotation.y += delta * 4))
  })
  return (
    <group position-y={-0.35}>
      <mesh position-y={-0.03}>
        <cylinderGeometry args={[0.78, 0.82, 0.06, 64]} />
        <meshStandardMaterial color="#1c1917" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position-y={0.002} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.74, 64]} />
        <meshStandardMaterial color="#14532d" roughness={0.9} />
      </mesh>
      {buildings.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position-y={b.h / 2}>
            <boxGeometry args={[b.w, b.h, b.w]} />
            <meshStandardMaterial color="#f5f5f4" roughness={0.4} />
          </mesh>
          {/* Solar roof */}
          <mesh position-y={b.h + 0.006}>
            <boxGeometry args={[b.w * 0.9, 0.012, b.w * 0.9]} />
            <meshStandardMaterial color="#e9b949" metalness={1} roughness={0.2} emissive="#e9b949" emissiveIntensity={0.5} />
          </mesh>
        </group>
      ))}
      {/* Central solar tower */}
      <mesh position-y={0.35}>
        <cylinderGeometry args={[0.04, 0.07, 0.7, 16]} />
        <meshStandardMaterial color="#e7e5e4" roughness={0.3} />
      </mesh>
      <mesh position-y={0.72}>
        <sphereGeometry args={[0.06, 20, 14]} />
        <meshBasicMaterial color={neon('#ffd166', 3)} toneMapped={false} />
      </mesh>
      {/* Wind trees */}
      {[
        [0.6, 0.2],
        [-0.55, -0.35],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position-y={0.12}>
            <cylinderGeometry args={[0.008, 0.012, 0.24, 6]} />
            <meshStandardMaterial color="#d6d3d1" />
          </mesh>
          <group ref={(el) => (rotors.current[i] = el)} position-y={0.26}>
            {[0, 1, 2].map((k) => (
              <mesh key={k} rotation-y={(k * Math.PI * 2) / 3}>
                <boxGeometry args={[0.09, 0.05, 0.005]} />
                <meshStandardMaterial color="#86efac" />
              </mesh>
            ))}
          </group>
        </group>
      ))}
      {/* Ring of shared energy */}
      <group ref={flow} position-y={0.03}>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2
          return (
            <mesh key={i} position={[Math.cos(a) * 0.68, 0, Math.sin(a) * 0.68]}>
              <sphereGeometry args={[0.018, 8, 6]} />
              <meshBasicMaterial color={neon('#2ee6ff', 3)} toneMapped={false} />
            </mesh>
          )
        })}
      </group>
      {/* Light dome */}
      <mesh>
        <sphereGeometry args={[0.8, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial color={neon('#e9b949', 0.8)} transparent opacity={0.08} depthWrite={false} blending={AdditiveBlending} side={BackSide} toneMapped={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.805, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial color={neon('#e9b949', 1.4)} wireframe transparent opacity={0.4} toneMapped={false} />
      </mesh>
    </group>
  )
}
