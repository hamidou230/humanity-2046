import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { neon } from '../core/neon'

const BOXES = [
  [-0.14, 0, '#f59e0b'],
  [0.12, 0, '#60a5fa'],
  [-0.1, 1, '#a3e635'],
  [0.14, 1, '#f472b6'],
  [0, 2, '#e5e7eb'],
]

/**
 * Kiva warehouse robot (2012): a small orange robot slides under a shelf
 * pod, lifts it and turns, to bring the goods to the people.
 */
export function KivaRobot({ animate = true }) {
  const pod = useRef(null)
  const robot = useRef(null)
  useFrame(({ clock }) => {
    if (!animate) return
    const t = clock.elapsedTime
    const lift = Math.max(0, Math.sin(t * 0.8)) * 0.06
    pod.current.position.y = lift
    robot.current.rotation.y = Math.sin(t * 0.4) * 0.6
  })
  return (
    <group position-y={-0.35}>
      {/* Warehouse floor with guiding marks */}
      <mesh position-y={-0.03}>
        <boxGeometry args={[1.3, 0.04, 1.3]} />
        <meshStandardMaterial color="#3f3f46" roughness={0.9} />
      </mesh>
      {[-0.45, 0, 0.45].flatMap((x) =>
        [-0.45, 0, 0.45].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0, z]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[0.06, 0.06]} />
            <meshBasicMaterial color="#e5e7eb" />
          </mesh>
        )),
      )}
      <group ref={robot}>
        {/* Robot */}
        <mesh position-y={0.08}>
          <boxGeometry args={[0.6, 0.14, 0.5]} />
          <meshStandardMaterial color="#f97316" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position-y={0.16}>
          <cylinderGeometry args={[0.16, 0.16, 0.03, 32]} />
          <meshStandardMaterial color="#27272a" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0.301, 0.08, 0]}>
          <boxGeometry args={[0.01, 0.03, 0.2]} />
          <meshBasicMaterial color={neon('#2ee6ff', 2.4)} toneMapped={false} />
        </mesh>
        {/* Shelf pod */}
        <group ref={pod} position-y={0.18}>
          {[
            [-0.3, -0.3],
            [0.3, -0.3],
            [-0.3, 0.3],
            [0.3, 0.3],
          ].map(([x, z]) => (
            <mesh key={`${x}${z}`} position={[x, 0.45, z]}>
              <boxGeometry args={[0.03, 0.9, 0.03]} />
              <meshStandardMaterial color="#a1a1aa" metalness={0.8} roughness={0.35} />
            </mesh>
          ))}
          {[0.04, 0.34, 0.64, 0.9].map((y) => (
            <mesh key={y} position-y={y}>
              <boxGeometry args={[0.64, 0.02, 0.64]} />
              <meshStandardMaterial color="#facc15" roughness={0.5} />
            </mesh>
          ))}
          {BOXES.map(([x, level, color], i) => (
            <mesh key={i} position={[x, 0.15 + level * 0.3, (i % 2) * 0.1 - 0.05]}>
              <boxGeometry args={[0.2, 0.2, 0.22]} />
              <meshStandardMaterial color={color} roughness={0.7} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}
