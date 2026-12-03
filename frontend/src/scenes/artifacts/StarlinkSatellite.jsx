import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { neon } from '../core/neon'

const TRAIN = 8

/**
 * First Starlink satellites (2019): a flat satellite with its single solar
 * wing, above the curve of the Earth, followed by a "train" of others
 * just after launch.
 */
export function StarlinkSatellite({ animate = true }) {
  const sat = useRef(null)
  const train = useRef(null)
  useFrame(({ clock }, delta) => {
    if (!animate) return
    sat.current.position.y = 0.25 + Math.sin(clock.elapsedTime * 0.9) * 0.03
    train.current.rotation.y -= delta * 0.4
  })
  return (
    <group>
      {/* Curve of the Earth */}
      <mesh position-y={-1.55}>
        <sphereGeometry args={[1.3, 48, 32, 0, Math.PI * 2, 0, 0.6]} />
        <meshStandardMaterial color="#1d4ed8" emissive="#1e3a8a" emissiveIntensity={0.6} roughness={0.6} />
      </mesh>
      {/* Train of satellites in a row */}
      <group ref={train} position-y={-0.05}>
        {Array.from({ length: TRAIN }, (_, i) => {
          const a = (i / TRAIN) * Math.PI * 0.9
          return (
            <mesh key={i} position={[Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62]}>
              <sphereGeometry args={[0.014, 8, 6]} />
              <meshBasicMaterial color={neon('#e5e7eb', 2.6)} toneMapped={false} />
            </mesh>
          )
        })}
      </group>
      {/* The satellite */}
      <group ref={sat} position-y={0.25} rotation={[0.2, 0.5, 0]}>
        <mesh>
          <boxGeometry args={[0.36, 0.04, 0.22]} />
          <meshStandardMaterial color="#d4d4d8" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[0.02, 0.06, 0.02]} />
          <meshStandardMaterial color="#71717a" />
        </mesh>
        <mesh position={[0, 0.09, 0]} rotation-x={-0.25}>
          <boxGeometry args={[0.2, 0.005, 0.8]} />
          <meshStandardMaterial color="#1e3a8a" metalness={0.7} roughness={0.25} emissive="#2563eb" emissiveIntensity={0.35} />
        </mesh>
        {[-0.3, -0.15, 0, 0.15, 0.3].map((z) => (
          <mesh key={z} position={[0, 0.094 + z * Math.sin(0.25), z * Math.cos(0.25)]} rotation-x={-0.25}>
            <boxGeometry args={[0.2, 0.002, 0.005]} />
            <meshBasicMaterial color="#94a3b8" />
          </mesh>
        ))}
      </group>
    </group>
  )
}
