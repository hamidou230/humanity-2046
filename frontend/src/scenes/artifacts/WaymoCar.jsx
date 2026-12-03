import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, DoubleSide } from 'three'
import { neon } from '../core/neon'

/**
 * Waymo One (2020): a driverless car with its spinning lidar dome on the
 * roof, sweeping the road around it with laser pulses.
 */
export function WaymoCar({ animate = true }) {
  const lidar = useRef(null)
  const pulse = useRef(null)
  useFrame(({ clock }, delta) => {
    if (!animate) return
    lidar.current.rotation.y += delta * 6
    const p = (clock.elapsedTime * 0.6) % 1
    pulse.current.scale.setScalar(0.4 + p * 1.6)
    pulse.current.material.opacity = (1 - p) * 0.6
  })
  const body = <meshStandardMaterial color="#f8fafc" roughness={0.25} metalness={0.4} />
  const glass = <meshStandardMaterial color="#0f172a" roughness={0.1} metalness={0.9} />
  return (
    <group position-y={-0.25}>
      {/* Road */}
      <mesh position-y={-0.16}>
        <boxGeometry args={[1.5, 0.02, 0.9]} />
        <meshStandardMaterial color="#27272a" roughness={0.95} />
      </mesh>
      {[-0.55, -0.15, 0.25, 0.65].map((x) => (
        <mesh key={x} position={[x, -0.145, 0.38]}>
          <boxGeometry args={[0.2, 0.005, 0.025]} />
          <meshBasicMaterial color="#facc15" />
        </mesh>
      ))}
      {/* Body and cabin */}
      <mesh position-y={0}>
        <boxGeometry args={[0.95, 0.2, 0.44]} />
        {body}
      </mesh>
      <mesh position={[-0.05, 0.17, 0]}>
        <boxGeometry args={[0.55, 0.16, 0.4]} />
        {glass}
      </mesh>
      <mesh position={[-0.05, 0.26, 0]}>
        <boxGeometry args={[0.5, 0.03, 0.38]} />
        {body}
      </mesh>
      {/* Wheels */}
      {[0.3, -0.3].flatMap((x) =>
        [0.22, -0.22].map((z) => (
          <mesh key={`${x}${z}`} position={[x, -0.08, z]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.08, 0.08, 0.06, 20]} />
            <meshStandardMaterial color="#111827" roughness={0.8} />
          </mesh>
        )),
      )}
      {/* Headlights */}
      <mesh position={[0.476, 0.02, 0]}>
        <boxGeometry args={[0.01, 0.04, 0.34]} />
        <meshBasicMaterial color={neon('#ffffff', 2)} toneMapped={false} />
      </mesh>
      {/* Lidar dome */}
      <mesh position={[-0.05, 0.3, 0]}>
        <cylinderGeometry args={[0.07, 0.08, 0.06, 24]} />
        {body}
      </mesh>
      <group ref={lidar} position={[-0.05, 0.37, 0]}>
        <mesh>
          <cylinderGeometry args={[0.055, 0.055, 0.08, 24]} />
          {glass}
        </mesh>
        <mesh position-x={0.056}>
          <boxGeometry args={[0.005, 0.05, 0.02]} />
          <meshBasicMaterial color={neon('#2ee6ff', 3)} toneMapped={false} />
        </mesh>
      </group>
      {/* Laser sweep on the road */}
      <mesh ref={pulse} position-y={-0.14} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.48, 0.5, 64]} />
        <meshBasicMaterial color={neon('#2ee6ff', 2)} transparent opacity={0.5} depthWrite={false} blending={AdditiveBlending} side={DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  )
}
