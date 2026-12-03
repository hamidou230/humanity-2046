import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { neon } from '../core/neon'

const DOMES = [
  { x: 0, z: 0, r: 0.36 },
  { x: -0.45, z: 0.2, r: 0.22 },
  { x: 0.42, z: 0.22, r: 0.24 },
]

/**
 * Selene (fiction, 2042): an imagined lunar base of 3D-printed regolith
 * domes linked by tunnels, with solar panels; the Earth rises above it.
 */
export function SeleneHabitat({ animate = true }) {
  const earth = useRef(null)
  const lights = useRef(null)
  useFrame(({ clock }) => {
    if (!animate) return
    const t = clock.elapsedTime
    earth.current.position.y = 0.62 + Math.sin(t * 0.8) * 0.04
    earth.current.rotation.y += 0.004
    lights.current.material.color.set('#ffd166').multiplyScalar(2 + Math.sin(t * 3) * 0.8)
  })
  return (
    <group position-y={-0.25}>
      {/* Lunar ground */}
      <mesh position-y={-0.04}>
        <cylinderGeometry args={[0.8, 0.84, 0.08, 48]} />
        <meshStandardMaterial color="#9ca3af" roughness={1} />
      </mesh>
      {[
        [0.55, -0.4, 0.09],
        [-0.3, -0.5, 0.06],
      ].map(([x, z, r]) => (
        <mesh key={x} position={[x, 0.005, z]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[r * 0.6, r, 24]} />
          <meshStandardMaterial color="#6b7280" roughness={1} />
        </mesh>
      ))}
      {DOMES.map((d) => (
        <group key={d.x} position={[d.x, 0, d.z]}>
          <mesh>
            <sphereGeometry args={[d.r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#e7e5e4" roughness={0.85} />
          </mesh>
          <mesh scale={1.01}>
            <sphereGeometry args={[d.r, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshBasicMaterial color={neon('#8b5cf6', 1.2)} wireframe toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* Tunnels */}
      {[
        [-0.24, 0.1, 0.5],
        [0.22, 0.11, -0.5],
      ].map(([x, z, rot]) => (
        <mesh key={x} position={[x, 0.06, z]} rotation={[0, rot, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.25, 12]} />
          <meshStandardMaterial color="#d6d3d1" roughness={0.8} />
        </mesh>
      ))}
      {/* Windows (blinking warm lights) */}
      <mesh ref={lights} position={[0, 0.14, 0.33]}>
        <boxGeometry args={[0.16, 0.05, 0.02]} />
        <meshBasicMaterial color={neon('#ffd166', 2.4)} toneMapped={false} />
      </mesh>
      {/* Solar panels */}
      {[-0.15, 0.15].map((x) => (
        <group key={x} position={[x, 0.12, -0.55]}>
          <mesh rotation-x={-0.6}>
            <boxGeometry args={[0.26, 0.16, 0.01]} />
            <meshStandardMaterial color="#1e3a8a" metalness={0.8} roughness={0.2} emissive="#1d4ed8" emissiveIntensity={0.4} />
          </mesh>
        </group>
      ))}
      {/* The Earth above the horizon */}
      <mesh ref={earth} position={[0.35, 0.62, -0.2]}>
        <sphereGeometry args={[0.13, 32, 24]} />
        <meshStandardMaterial color="#3b82f6" emissive="#1e40af" emissiveIntensity={0.6} roughness={0.6} />
      </mesh>
    </group>
  )
}
