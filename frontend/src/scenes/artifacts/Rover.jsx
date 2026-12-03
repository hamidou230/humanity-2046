import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { neon } from '../core/neon'

const WHEELS = [-0.42, 0, 0.42].flatMap((x) => [
  [x, -0.28, 0.36],
  [x, -0.28, -0.36],
])

/**
 * Curiosity (2012): the Mars rover, with its six wheels on rocker-bogies,
 * camera mast, robotic arm and power generator. On a patch of red ground.
 */
export function Rover({ animate = true }) {
  const head = useRef(null)
  const arm = useRef(null)
  useFrame(({ clock }) => {
    if (!animate) return
    const t = clock.elapsedTime
    head.current.rotation.y = Math.sin(t * 0.7) * 0.7
    arm.current.rotation.z = -0.4 + Math.sin(t * 0.9) * 0.15
  })
  const white = <meshStandardMaterial color="#e5e7eb" roughness={0.45} metalness={0.4} />
  const dark = <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.7} />
  return (
    <group position-y={-0.05}>
      {/* Martian ground */}
      <mesh position-y={-0.42}>
        <cylinderGeometry args={[0.8, 0.85, 0.06, 48]} />
        <meshStandardMaterial color="#9a4a2a" roughness={1} emissive="#3a1205" emissiveIntensity={0.4} />
      </mesh>
      {/* Body */}
      <mesh position-y={-0.05}>
        <boxGeometry args={[0.85, 0.22, 0.5]} />
        {white}
      </mesh>
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[0.8, 0.03, 0.55]} />
        {dark}
      </mesh>
      {/* Wheels and suspension */}
      {WHEELS.map(([x, y, z]) => (
        <mesh key={`${x}${z}`} position={[x, y, z]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.11, 0.11, 0.09, 20]} />
          <meshStandardMaterial color="#64748b" roughness={0.6} metalness={0.6} />
        </mesh>
      ))}
      {[0.33, -0.33].map((z) => (
        <mesh key={z} position={[0, -0.17, z]} rotation-z={0.1}>
          <boxGeometry args={[0.9, 0.03, 0.03]} />
          {dark}
        </mesh>
      ))}
      {/* Mast and camera head */}
      <mesh position={[0.28, 0.32, 0.15]}>
        <cylinderGeometry args={[0.025, 0.03, 0.5, 10]} />
        {white}
      </mesh>
      <group ref={head} position={[0.28, 0.6, 0.15]}>
        <mesh>
          <boxGeometry args={[0.1, 0.09, 0.2]} />
          {white}
        </mesh>
        {[-0.05, 0.05].map((z) => (
          <mesh key={z} position={[0.055, 0, z]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.022, 0.022, 0.02, 12]} />
            <meshBasicMaterial color={neon('#2ee6ff', 3)} toneMapped={false} />
          </mesh>
        ))}
      </group>
      {/* Robotic arm */}
      <group ref={arm} position={[0.43, -0.02, -0.1]}>
        <mesh position={[0.15, 0, 0]}>
          <boxGeometry args={[0.3, 0.03, 0.03]} />
          {dark}
        </mesh>
        <mesh position={[0.31, -0.06, 0]}>
          <boxGeometry args={[0.06, 0.1, 0.06]} />
          {white}
        </mesh>
      </group>
      {/* Power generator (RTG) at the back */}
      <mesh position={[-0.5, 0.05, 0]} rotation-z={0.9}>
        <cylinderGeometry args={[0.06, 0.06, 0.26, 12]} />
        <meshStandardMaterial color="#1f2937" emissive="#f97316" emissiveIntensity={0.3} roughness={0.5} />
      </mesh>
    </group>
  )
}
