import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { neon } from '../core/neon'

/** A closed ECG trace around a circle. */
function ecgRing(radius, beats) {
  const points = []
  const steps = 360
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const p = (t * beats) % 1
    const y = 0.06 * Math.exp(-(((p - 0.4) * 60) ** 2)) - 0.02 * Math.exp(-(((p - 0.45) * 50) ** 2)) + 0.015 * Math.exp(-(((p - 0.65) * 15) ** 2))
    const a = t * Math.PI * 2
    points.push(Math.cos(a) * radius, y, Math.sin(a) * radius)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  return geometry
}

/**
 * Asclepios (fiction, 2036): an imagined personal medical AI — a calm
 * glowing core above a health wristband, wrapped in a heartbeat trace.
 */
export function AsclepiosAssistant({ animate = true }) {
  const core = useRef(null)
  const ring = useRef(null)
  const ecg = useMemo(() => ecgRing(0.5, 6), [])
  useFrame(({ clock }, delta) => {
    if (!animate) return
    const t = clock.elapsedTime
    core.current.position.y = 0.18 + Math.sin(t * 1.2) * 0.04
    core.current.scale.setScalar(1 + Math.pow(Math.max(0, Math.sin(t * 3)), 8) * 0.12)
    ring.current.rotation.y += delta * 0.6
  })
  return (
    <group>
      {/* Wristband */}
      <mesh position-y={-0.3} rotation-x={Math.PI / 2} scale={[1, 0.75, 1]}>
        <torusGeometry args={[0.26, 0.05, 16, 64]} />
        <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[0, -0.3, 0.2]}>
        <boxGeometry args={[0.16, 0.1, 0.03]} />
        <meshBasicMaterial color={neon('#67e8f9', 1.8)} toneMapped={false} />
      </mesh>
      {/* AI core */}
      <group ref={core}>
        <mesh>
          <sphereGeometry args={[0.17, 32, 24]} />
          <meshBasicMaterial color={neon('#f9a8d4', 2.2)} toneMapped={false} />
        </mesh>
        <mesh scale={1.35}>
          <icosahedronGeometry args={[0.17, 1]} />
          <meshBasicMaterial color={neon('#8b5cf6', 1.6)} wireframe toneMapped={false} />
        </mesh>
      </group>
      {/* Heartbeat trace */}
      <group ref={ring} position-y={0.05}>
        <lineLoop geometry={ecg}>
          <lineBasicMaterial color={neon('#34d399', 2.6)} toneMapped={false} />
        </lineLoop>
      </group>
    </group>
  )
}
