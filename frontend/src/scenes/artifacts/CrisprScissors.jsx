import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { neon } from '../core/neon'

const PAIRS = 22
const CUT = 11 // the base pair where Cas9 cuts

/**
 * CRISPR-Cas9 (2012): a DNA double helix, cut at one precise spot by a pair
 * of glowing "genetic scissors" inside the Cas9 protein.
 */
export function CrisprScissors({ animate = true }) {
  const helix = useRef(null)
  const bladesRef = useRef([])
  const pairs = useMemo(() => Array.from({ length: PAIRS }, (_, i) => ({ y: (i - PAIRS / 2) * 0.06, a: i * 0.5 })), [])
  useFrame(({ clock }, delta) => {
    if (!animate) return
    helix.current.rotation.y += delta * 0.4
    const open = 0.25 + Math.abs(Math.sin(clock.elapsedTime * 1.5)) * 0.35
    bladesRef.current.forEach((blade, i) => blade && (blade.rotation.z = i ? -open : open))
  })
  return (
    <group rotation-z={0.3}>
      <group ref={helix}>
        {pairs.map(({ y, a }, i) =>
          i === CUT ? null : (
            <group key={y} position-y={y} rotation-y={a}>
              <mesh position-x={0.16}>
                <sphereGeometry args={[0.03, 12, 10]} />
                <meshStandardMaterial color="#60a5fa" emissive="#1d4ed8" emissiveIntensity={0.6} />
              </mesh>
              <mesh position-x={-0.16}>
                <sphereGeometry args={[0.03, 12, 10]} />
                <meshStandardMaterial color="#f472b6" emissive="#be185d" emissiveIntensity={0.6} />
              </mesh>
              <mesh rotation-z={Math.PI / 2}>
                <cylinderGeometry args={[0.01, 0.01, 0.3, 6]} />
                <meshStandardMaterial color={i % 2 ? '#a7f3d0' : '#fde68a'} />
              </mesh>
            </group>
          ),
        )}
      </group>
      {/* Cas9 protein and the scissors at the cut */}
      <group position-y={(CUT - PAIRS / 2) * 0.06}>
        <mesh>
          <sphereGeometry args={[0.24, 32, 24]} />
          <meshStandardMaterial color="#a78bfa" transparent opacity={0.22} roughness={0.2} depthWrite={false} />
        </mesh>
        <group position-x={0.3}>
          {[0, 1].map((i) => (
            <group key={i} ref={(el) => (bladesRef.current[i] = el)}>
              <mesh position-x={-0.14}>
                <boxGeometry args={[0.28, 0.025, 0.012]} />
                <meshBasicMaterial color={neon('#e0f2fe', 2.2)} toneMapped={false} />
              </mesh>
              <mesh position-x={0.07}>
                <torusGeometry args={[0.04, 0.01, 8, 20]} />
                <meshBasicMaterial color={neon('#8b5cf6', 2.2)} toneMapped={false} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  )
}
