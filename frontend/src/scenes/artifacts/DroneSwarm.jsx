import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { neon } from '../core/neon'

const DRONES = Array.from({ length: 9 }, (_, i) => ({ orbit: 0.35 + (i % 3) * 0.17, phase: (i / 9) * Math.PI * 2, height: ((i % 4) - 1.5) * 0.14, speed: 0.6 + (i % 3) * 0.2 }))

function Drone({ light }) {
  return (
    <group scale={0.55}>
      <mesh>
        <boxGeometry args={[0.08, 0.035, 0.08]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.5} roughness={0.35} />
      </mesh>
      {[0.785, -0.785].map((r) => (
        <mesh key={r} rotation-y={r}>
          <boxGeometry args={[0.26, 0.012, 0.018]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
      ))}
      {[
        [0.09, 0.09],
        [-0.09, 0.09],
        [0.09, -0.09],
        [-0.09, -0.09],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.02, z]}>
          <cylinderGeometry args={[0.05, 0.05, 0.004, 16]} />
          <meshStandardMaterial color="#94a3b8" transparent opacity={0.5} />
        </mesh>
      ))}
      <mesh position-y={-0.025}>
        <sphereGeometry args={[0.018, 10, 8]} />
        <meshBasicMaterial color={neon(light, 3)} toneMapped={false} />
      </mesh>
    </group>
  )
}

/**
 * The Hive (fiction, 2037): an imagined swarm of rescue drones flying in
 * formation around a beacon, like bees around their hive.
 */
export function DroneSwarm({ animate = true }) {
  const drones = useRef([])
  const beacon = useRef(null)
  useFrame(({ clock }) => {
    const t = animate ? clock.elapsedTime : 0
    drones.current.forEach((drone, i) => {
      if (!drone) return
      const d = DRONES[i]
      const a = d.phase + t * d.speed
      drone.position.set(Math.cos(a) * d.orbit, d.height + Math.sin(t * 2 + i) * 0.03, Math.sin(a) * d.orbit)
      drone.rotation.y = -a
    })
    beacon.current.material.color.set('#f59e0b').multiplyScalar(1.8 + Math.max(0, Math.sin(t * 3)) * 1.5)
  })
  return (
    <group>
      <mesh ref={beacon}>
        <octahedronGeometry args={[0.1, 0]} />
        <meshBasicMaterial color={neon('#f59e0b', 2.4)} toneMapped={false} />
      </mesh>
      {DRONES.map((_, i) => (
        <group key={i} ref={(el) => (drones.current[i] = el)}>
          <Drone light={i % 3 ? '#2ee6ff' : '#f87171'} />
        </group>
      ))}
    </group>
  )
}
