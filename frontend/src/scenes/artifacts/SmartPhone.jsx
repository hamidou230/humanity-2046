import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { neon } from '../core/neon'

const ICONS = ['#34d399', '#60a5fa', '#f472b6', '#facc15', '#a78bfa', '#fb923c', '#2ee6ff', '#f87171', '#4ade80', '#e5e7eb', '#38bdf8', '#fbbf24', '#c084fc', '#f43f5e', '#22d3ee', '#a3e635']

/**
 * iPhone (2007): a slab of glass and metal with a multi-touch screen full of
 * app icons and a single home button. Stylised, without any brand mark.
 */
export function SmartPhone({ animate = true }) {
  const phone = useRef(null)
  const touch = useRef(null)
  useFrame(({ clock }) => {
    if (!animate) return
    const t = clock.elapsedTime
    phone.current.rotation.y = Math.sin(t * 0.5) * 0.5
    phone.current.rotation.x = -0.1 + Math.sin(t * 0.7) * 0.05
    const p = (t * 0.8) % 1
    touch.current.scale.setScalar(0.3 + p)
    touch.current.material.opacity = 1 - p
  })
  return (
    <group ref={phone}>
      <RoundedBox args={[0.62, 1.16, 0.06]} radius={0.07} smoothness={4}>
        <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.25} />
      </RoundedBox>
      <mesh position-z={0.031}>
        <planeGeometry args={[0.6, 1.14]} />
        <meshStandardMaterial color="#09090b" roughness={0.1} metalness={0.4} />
      </mesh>
      {/* Screen with icons */}
      <mesh position-z={0.032}>
        <planeGeometry args={[0.5, 0.8]} />
        <meshBasicMaterial color={neon('#1e3a8a', 0.8)} toneMapped={false} />
      </mesh>
      {ICONS.map((color, i) => (
        <mesh key={i} position={[-0.17 + (i % 4) * 0.115, 0.3 - Math.floor(i / 4) * 0.14, 0.034]}>
          <planeGeometry args={[0.08, 0.08]} />
          <meshBasicMaterial color={neon(color, 1.5)} toneMapped={false} />
        </mesh>
      ))}
      {/* Home button */}
      <mesh position={[0, -0.5, 0.032]}>
        <ringGeometry args={[0.035, 0.045, 32]} />
        <meshBasicMaterial color="#52525b" />
      </mesh>
      {/* A finger tap ripple */}
      <mesh ref={touch} position={[0.06, -0.08, 0.036]}>
        <ringGeometry args={[0.04, 0.05, 32]} />
        <meshBasicMaterial color={neon('#ffffff', 2)} transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  )
}
