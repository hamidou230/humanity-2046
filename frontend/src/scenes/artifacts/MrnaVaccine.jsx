import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CatmullRomCurve3, Vector3 } from 'three'
import { neon } from '../core/neon'

/**
 * First mRNA COVID-19 vaccine (2020): a vaccine vial and a syringe, with
 * a strand of messenger RNA — the "recipe" given to the cells — floating by.
 */
export function MrnaVaccine({ animate = true }) {
  const strand = useRef(null)
  const curve = useMemo(() => {
    const points = []
    for (let i = 0; i <= 40; i += 1) {
      const t = i / 40
      points.push(new Vector3(Math.cos(t * Math.PI * 2) * 0.55, Math.sin(t * Math.PI * 10) * 0.05, Math.sin(t * Math.PI * 2) * 0.55))
    }
    return new CatmullRomCurve3(points, true)
  }, [])
  useFrame((_, delta) => {
    if (animate) strand.current.rotation.y += delta * 0.5
  })
  return (
    <group position-y={-0.1}>
      {/* Vial */}
      <group position={[-0.14, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.12, 0.12, 0.42, 32]} />
          <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.35} roughness={0.05} transmission={0} depthWrite={false} />
        </mesh>
        <mesh position-y={-0.05}>
          <cylinderGeometry args={[0.105, 0.105, 0.3, 32]} />
          <meshStandardMaterial color="#fbcfe8" emissive="#f472b6" emissiveIntensity={0.5} transparent opacity={0.85} />
        </mesh>
        <mesh position-y={0.25}>
          <cylinderGeometry args={[0.09, 0.09, 0.08, 32]} />
          <meshStandardMaterial color="#9ca3af" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position-y={0.3}>
          <cylinderGeometry args={[0.1, 0.1, 0.04, 32]} />
          <meshStandardMaterial color="#7c3aed" roughness={0.4} />
        </mesh>
      </group>
      {/* Syringe */}
      <group position={[0.2, 0.05, 0.05]} rotation-z={-0.6}>
        <mesh>
          <cylinderGeometry args={[0.04, 0.04, 0.4, 20]} />
          <meshPhysicalMaterial color="#f8fafc" transparent opacity={0.45} roughness={0.1} depthWrite={false} />
        </mesh>
        <mesh position-y={-0.05}>
          <cylinderGeometry args={[0.034, 0.034, 0.22, 20]} />
          <meshStandardMaterial color="#fbcfe8" emissive="#f472b6" emissiveIntensity={0.4} />
        </mesh>
        <mesh position-y={0.26}>
          <cylinderGeometry args={[0.012, 0.012, 0.16, 8]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
        <mesh position-y={0.35}>
          <cylinderGeometry args={[0.05, 0.05, 0.015, 20]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
        <mesh position-y={-0.28}>
          <cylinderGeometry args={[0.003, 0.003, 0.16, 6]} />
          <meshStandardMaterial color="#e5e7eb" metalness={1} roughness={0.2} />
        </mesh>
      </group>
      {/* Messenger RNA strand */}
      <mesh ref={strand} position-y={0.05}>
        <tubeGeometry args={[curve, 200, 0.008, 6, true]} />
        <meshBasicMaterial color={neon('#f472b6', 2.4)} toneMapped={false} />
      </mesh>
    </group>
  )
}
