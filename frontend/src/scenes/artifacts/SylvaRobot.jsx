import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { neon } from '../core/neon'

const LEGS = [-0.2, 0, 0.2].flatMap((x, i) => [
  { x, side: 1, phase: i % 2 ? 0 : Math.PI },
  { x, side: -1, phase: i % 2 ? Math.PI : 0 },
])

/**
 * Sylva (fiction, 2034): an imagined six-legged reforestation robot that
 * carries a young tree on its back and glowing seed pods.
 */
export function SylvaRobot({ animate = true }) {
  const legs = useRef([])
  const body = useRef(null)
  const pods = useRef(null)
  useFrame(({ clock }) => {
    const t = animate ? clock.elapsedTime * 3 : 0
    legs.current.forEach((leg, i) => {
      if (leg) leg.rotation.x = Math.sin(t + LEGS[i].phase) * 0.25 * LEGS[i].side
    })
    body.current.position.y = Math.abs(Math.sin(t)) * 0.015
    pods.current.material.color.set('#a3e635').multiplyScalar(1.8 + Math.sin(t * 0.7) * 0.6)
  })
  return (
    <group position-y={-0.15}>
      <group ref={body}>
        {/* Body shell */}
        <mesh scale={[1, 0.45, 0.7]}>
          <sphereGeometry args={[0.36, 32, 16]} />
          <meshStandardMaterial color="#e7efe9" roughness={0.35} metalness={0.2} />
        </mesh>
        <mesh position-y={0.02} rotation-x={Math.PI / 2} scale={[1, 0.7, 1]}>
          <torusGeometry args={[0.35, 0.012, 8, 64]} />
          <meshBasicMaterial color={neon('#34d399', 2.4)} toneMapped={false} />
        </mesh>
        {/* Sensor eye */}
        <mesh position={[0.34, 0.02, 0]}>
          <sphereGeometry args={[0.05, 16, 12]} />
          <meshBasicMaterial color={neon('#2ee6ff', 2.8)} toneMapped={false} />
        </mesh>
        {/* Young tree on its back */}
        <mesh position-y={0.25}>
          <cylinderGeometry args={[0.015, 0.022, 0.24, 8]} />
          <meshStandardMaterial color="#7c4a21" />
        </mesh>
        <mesh position-y={0.44}>
          <icosahedronGeometry args={[0.14, 1]} />
          <meshStandardMaterial color="#22c55e" emissive="#166534" emissiveIntensity={0.5} flatShading />
        </mesh>
        <mesh position-y={0.14} scale={[1, 0.4, 1]}>
          <cylinderGeometry args={[0.09, 0.11, 0.12, 16]} />
          <meshStandardMaterial color="#3f2a1a" roughness={1} />
        </mesh>
        {/* Seed pods */}
        <mesh ref={pods} position={[-0.2, 0.12, 0]}>
          <icosahedronGeometry args={[0.04, 0]} />
          <meshBasicMaterial color={neon('#a3e635', 2)} toneMapped={false} />
        </mesh>
      </group>
      {LEGS.map((leg, i) => (
        <group key={i} ref={(el) => (legs.current[i] = el)} position={[leg.x, 0, leg.side * 0.2]}>
          <mesh position={[0, -0.04, leg.side * 0.1]} rotation-x={leg.side * -0.9}>
            <capsuleGeometry args={[0.018, 0.16, 4, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.18, leg.side * 0.2]}>
            <capsuleGeometry args={[0.015, 0.18, 4, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
