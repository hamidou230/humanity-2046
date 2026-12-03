import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending } from 'three'
import { neon } from '../core/neon'

const WAVES = 3

/**
 * First commercial 5G networks (2019): a lattice mast with three antenna
 * panels at the top, sending out waves of signal.
 */
export function Antenna5G({ animate = true }) {
  const waves = useRef([])
  useFrame(({ clock }) => {
    const t = animate ? clock.elapsedTime : 0
    waves.current.forEach((wave, i) => {
      if (!wave) return
      const p = (t * 0.5 + i / WAVES) % 1
      wave.scale.setScalar(0.3 + p * 1.6)
      wave.material.opacity = (1 - p) * 0.8
    })
  })
  const steel = <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.3} />
  return (
    <group position-y={-0.15}>
      {/* Lattice mast */}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08]}>
            <cylinderGeometry args={[0.01, 0.014, 1.2, 6]} />
            {steel}
          </mesh>
        )
      })}
      {[-0.45, -0.25, -0.05, 0.15, 0.35].map((y) => (
        <mesh key={y} position-y={y} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.085, 0.006, 4, 3]} />
          {steel}
        </mesh>
      ))}
      <mesh position-y={-0.62}>
        <cylinderGeometry args={[0.25, 0.28, 0.05, 24]} />
        <meshStandardMaterial color="#334155" roughness={0.8} />
      </mesh>
      {/* Antenna panels */}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 0.15, 0.48, Math.sin(a) * 0.15]} rotation-y={-a + Math.PI / 2}>
            <boxGeometry args={[0.1, 0.28, 0.03]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.4} />
          </mesh>
        )
      })}
      <mesh position-y={0.66}>
        <sphereGeometry args={[0.025, 12, 8]} />
        <meshBasicMaterial color={neon('#f87171', 3)} toneMapped={false} />
      </mesh>
      {/* Signal waves */}
      {Array.from({ length: WAVES }, (_, i) => (
        <mesh key={i} ref={(el) => (waves.current[i] = el)} position-y={0.48} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.35, 0.006, 6, 96]} />
          <meshBasicMaterial color={neon('#e9b949', 2.4)} transparent opacity={0.6} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
