import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending } from 'three'
import { CanvasLabel } from '../core/CanvasLabel'
import { labelFont } from '../core/fonts'
import { neon } from '../core/neon'

const WIDTH = 2.4
const HEIGHT = 4
const RADIUS = WIDTH / 2
const SPRING = HEIGHT - RADIUS
const GOLD = '#e9b949'

/**
 * The way back to the main lobby: a gold arch with a cyan portal, like the
 * lobby doors seen from the other side. Walk into it or click it.
 */
export function ExitPortal({ exit, label, lang, dir, focused, reducedMotion, onSelect }) {
  const portal = useRef(null)
  useFrame(({ clock }) => {
    const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(clock.elapsedTime * 2)
    portal.current.material.opacity = (focused ? 0.45 : 0.22) + pulse * 0.1
  })
  const handleClick = (event) => {
    if (event.delta > 6) return
    event.stopPropagation()
    onSelect()
  }
  const gold = <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.4} roughness={0.25} metalness={1} />

  return (
    <group position={[exit.x, 0, exit.z]} rotation-y={exit.rotationY}>
      <group onClick={handleClick}>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * (RADIUS + 0.1), SPRING / 2, 0]}>
            <boxGeometry args={[0.2, SPRING, 0.28]} />
            {gold}
          </mesh>
        ))}
        <mesh position={[0, SPRING, 0]}>
          <torusGeometry args={[RADIUS + 0.1, 0.1, 12, 48, Math.PI]} />
          {gold}
        </mesh>
        <group position-z={-0.02}>
          <mesh ref={portal} position-y={SPRING / 2}>
            <planeGeometry args={[WIDTH, SPRING]} />
            <meshBasicMaterial color={neon('#2ee6ff', 1.2)} transparent opacity={0.25} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
          </mesh>
          <mesh position-y={SPRING}>
            <circleGeometry args={[RADIUS, 48, 0, Math.PI]} />
            <meshBasicMaterial color={neon('#2ee6ff', 1.2)} transparent opacity={0.25} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
          </mesh>
        </group>
      </group>
      <CanvasLabel text={label} font={labelFont(lang === 'ar' ? 'display' : 'tech', lang)} dir={dir} color="#7ff0ff" height={0.22} glow={12} position={[0, HEIGHT + 0.4, 0.2]} />
      <pointLight position={[0, 2, 1]} color="#2ee6ff" intensity={focused ? 6 : 2.5} distance={5} decay={1.8} />
    </group>
  )
}
