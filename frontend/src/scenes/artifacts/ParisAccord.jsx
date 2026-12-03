import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasLabel } from '../core/CanvasLabel'
import { labelFont } from '../core/fonts'
import { neon } from '../core/neon'

const PARTIES = 28 // stylised: one light per group of countries

/**
 * Paris Agreement (2015): the Earth surrounded by a ring of lights for the
 * countries that signed it, under the name of the conference, COP21.
 */
export function ParisAccord({ animate = true }) {
  const globe = useRef(null)
  const ring = useRef(null)
  const lights = useMemo(
    () => Array.from({ length: PARTIES }, (_, i) => ({ a: (i / PARTIES) * Math.PI * 2, c: ['#34d399', '#2ee6ff', '#e9b949', '#f472b6'][i % 4] })),
    [],
  )
  useFrame((_, delta) => {
    if (!animate) return
    globe.current.rotation.y += delta * 0.3
    ring.current.rotation.y -= delta * 0.15
  })
  return (
    <group>
      <group ref={globe}>
        <mesh>
          <sphereGeometry args={[0.38, 32, 24]} />
          <meshStandardMaterial color="#1e5aa8" roughness={0.5} emissive="#0c2d5a" emissiveIntensity={0.5} />
        </mesh>
        <mesh scale={1.01}>
          <sphereGeometry args={[0.38, 16, 12]} />
          <meshBasicMaterial color={neon('#34d399', 1.4)} wireframe toneMapped={false} />
        </mesh>
      </group>
      <group ref={ring} rotation-x={0.25}>
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.66, 0.006, 6, 128]} />
          <meshBasicMaterial color={neon('#e9b949', 1.6)} toneMapped={false} />
        </mesh>
        {lights.map((l) => (
          <mesh key={l.a} position={[Math.cos(l.a) * 0.66, 0, Math.sin(l.a) * 0.66]}>
            <sphereGeometry args={[0.025, 10, 8]} />
            <meshBasicMaterial color={neon(l.c, 2.6)} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <CanvasLabel text="COP21" font={labelFont('tech')} color="#e9b949" height={0.14} glow={10} position={[0, 0.62, 0]} />
    </group>
  )
}
