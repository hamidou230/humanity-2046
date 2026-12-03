import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide } from 'three'

/**
 * Hywind Scotland (2017): a floating wind turbine. Its tower stands on a
 * long ballasted buoy (a "spar") held in place by three mooring lines.
 */
export function FloatingTurbine({ animate = true }) {
  const rotor = useRef(null)
  const body = useRef(null)
  useFrame(({ clock }, delta) => {
    if (!animate) return
    rotor.current.rotation.z += delta * 1.6
    body.current.rotation.z = Math.sin(clock.elapsedTime * 0.8) * 0.025
  })
  const white = <meshStandardMaterial color="#f1f5f9" roughness={0.4} metalness={0.2} />
  return (
    <group position-y={-0.1} scale={0.95}>
      {/* Sea surface */}
      <mesh position-y={-0.1} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.7, 48]} />
        <meshStandardMaterial color="#0e7490" transparent opacity={0.55} roughness={0.1} side={DoubleSide} depthWrite={false} />
      </mesh>
      <group ref={body}>
        {/* Spar buoy under water */}
        <mesh position-y={-0.45}>
          <cylinderGeometry args={[0.06, 0.06, 0.7, 16]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.5} />
        </mesh>
        {/* Tower */}
        <mesh position-y={0.3}>
          <cylinderGeometry args={[0.018, 0.035, 0.8, 16]} />
          {white}
        </mesh>
        {/* Nacelle and rotor */}
        <mesh position={[0, 0.72, 0]} rotation-x={Math.PI / 2}>
          <capsuleGeometry args={[0.035, 0.1, 6, 12]} />
          {white}
        </mesh>
        <group ref={rotor} position={[0, 0.72, 0.09]}>
          <mesh>
            <sphereGeometry args={[0.03, 12, 8]} />
            {white}
          </mesh>
          {[0, 1, 2].map((i) => (
            <group key={i} rotation-z={(i * Math.PI * 2) / 3}>
              <mesh position-y={0.22}>
                <boxGeometry args={[0.035, 0.44, 0.008]} />
                {white}
              </mesh>
            </group>
          ))}
        </group>
      </group>
      {/* Mooring lines */}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 0.22, -0.55, Math.sin(a) * 0.22]} rotation={[Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]}>
            <cylinderGeometry args={[0.003, 0.003, 0.55, 4]} />
            <meshStandardMaterial color="#475569" />
          </mesh>
        )
      })}
    </group>
  )
}
