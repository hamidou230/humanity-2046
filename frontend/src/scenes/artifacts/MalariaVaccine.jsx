import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Shape } from 'three'
import { neon } from '../core/neon'

/**
 * RTS,S malaria vaccine (2021): a vaccine vial in front of a protective
 * shield, with a stylised mosquito kept at bay.
 */
export function MalariaVaccine({ animate = true }) {
  const mosquito = useRef(null)
  const shield = useRef(null)
  const shape = useMemo(() => {
    const s = new Shape()
    s.moveTo(0, 0.42)
    s.quadraticCurveTo(0.22, 0.34, 0.34, 0.36)
    s.quadraticCurveTo(0.34, -0.1, 0, -0.42)
    s.quadraticCurveTo(-0.34, -0.1, -0.34, 0.36)
    s.quadraticCurveTo(-0.22, 0.34, 0, 0.42)
    return s
  }, [])
  useFrame(({ clock }) => {
    if (!animate) return
    const t = clock.elapsedTime
    mosquito.current.position.set(Math.cos(t * 0.9) * 0.62, 0.25 + Math.sin(t * 2.3) * 0.06, Math.sin(t * 0.9) * 0.62)
    mosquito.current.rotation.y = -t * 0.9
    shield.current.material.opacity = 0.35 + Math.sin(t * 2) * 0.1
  })
  return (
    <group>
      <mesh ref={shield} position-z={-0.12}>
        <extrudeGeometry args={[shape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }]} />
        <meshBasicMaterial color={neon('#34d399', 1.8)} transparent opacity={0.35} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      {/* Vial */}
      <group position={[0, -0.1, 0.1]}>
        <mesh>
          <cylinderGeometry args={[0.1, 0.1, 0.36, 32]} />
          <meshPhysicalMaterial color="#f8fafc" transparent opacity={0.35} roughness={0.05} depthWrite={false} />
        </mesh>
        <mesh position-y={-0.04}>
          <cylinderGeometry args={[0.088, 0.088, 0.26, 32]} />
          <meshStandardMaterial color="#fef3c7" emissive="#f59e0b" emissiveIntensity={0.35} transparent opacity={0.85} />
        </mesh>
        <mesh position-y={0.22}>
          <cylinderGeometry args={[0.085, 0.085, 0.07, 32]} />
          <meshStandardMaterial color="#16a34a" roughness={0.4} />
        </mesh>
      </group>
      {/* Mosquito */}
      <group ref={mosquito} scale={0.9}>
        <mesh rotation-z={Math.PI / 2}>
          <capsuleGeometry args={[0.012, 0.09, 4, 8]} />
          <meshStandardMaterial color="#292524" />
        </mesh>
        {[1, -1].map((side) => (
          <mesh key={side} position={[0, 0.02, side * 0.04]} rotation-x={side * 0.4}>
            <boxGeometry args={[0.04, 0.003, 0.07]} />
            <meshStandardMaterial color="#e7e5e4" transparent opacity={0.6} />
          </mesh>
        ))}
        <mesh position-x={0.08} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.002, 0.002, 0.06, 4]} />
          <meshStandardMaterial color="#292524" />
        </mesh>
      </group>
    </group>
  )
}
