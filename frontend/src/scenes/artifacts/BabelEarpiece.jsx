import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import { AdditiveBlending } from 'three'
import { CanvasLabel } from '../core/CanvasLabel'
import { neon } from '../core/neon'

// "Hello" in several languages, orbiting the earpiece.
const WORDS = [
  { text: 'Bonjour', font: '600 100px "Space Grotesk Variable"' },
  { text: 'مرحبا', font: '600 100px "IBM Plex Sans Arabic"', dir: 'rtl' },
  { text: 'Hello', font: '600 100px "Space Grotesk Variable"' },
  { text: '你好', font: '600 100px sans-serif' },
  { text: 'Hola', font: '600 100px "Space Grotesk Variable"' },
  { text: 'Jambo', font: '600 100px "Space Grotesk Variable"' },
]
const ORBIT = 0.78
const WAVES = 3

/**
 * Babel (fiction, 2038): an imagined universal-translator earpiece, with
 * sound waves and greetings in many languages circling around it.
 */
export function BabelEarpiece({ animate = true }) {
  const orbit = useRef(null)
  const waves = useRef([])
  const body = useRef(null)

  useFrame(({ clock }, delta) => {
    const t = animate ? clock.elapsedTime : 0
    if (animate) {
      orbit.current.rotation.y += delta * 0.5
      body.current.rotation.y = Math.sin(t * 0.6) * 0.4
    }
    waves.current.forEach((wave, i) => {
      if (!wave) return
      const phase = (t * 0.5 + i / WAVES) % 1
      wave.scale.setScalar(0.35 + phase * 1.1)
      wave.material.opacity = (1 - phase) * 0.7
    })
  })

  return (
    <group>
      <group ref={body} rotation-z={-0.25}>
        {/* Earpiece shell */}
        <mesh>
          <sphereGeometry args={[0.2, 32, 24]} />
          <meshStandardMaterial color="#e8ecff" roughness={0.18} metalness={0.4} emissive="#8b5cf6" emissiveIntensity={0.25} />
        </mesh>
        <mesh position={[0.06, -0.24, 0]} rotation-z={0.2}>
          <capsuleGeometry args={[0.07, 0.32, 8, 16]} />
          <meshStandardMaterial color="#e8ecff" roughness={0.18} metalness={0.4} emissive="#8b5cf6" emissiveIntensity={0.25} />
        </mesh>
        {/* Glowing ring: the "listening" light */}
        <mesh position-z={0.17}>
          <torusGeometry args={[0.1, 0.014, 12, 48]} />
          <meshBasicMaterial color={neon('#8b5cf6', 3)} toneMapped={false} />
        </mesh>
      </group>

      {/* Sound waves */}
      {Array.from({ length: WAVES }, (_, i) => (
        <mesh key={i} ref={(el) => (waves.current[i] = el)}>
          <torusGeometry args={[0.45, 0.008, 6, 96]} />
          <meshBasicMaterial
            color={neon('#2ee6ff', 2)}
            transparent
            opacity={0.5}
            depthWrite={false}
            blending={AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Greetings in many languages */}
      <group ref={orbit}>
        {WORDS.map((word, i) => {
          const angle = (i / WORDS.length) * Math.PI * 2
          return (
            <Billboard key={word.text} position={[Math.cos(angle) * ORBIT, Math.sin(i * 1.7) * 0.25, Math.sin(angle) * ORBIT]}>
              <CanvasLabel text={word.text} font={word.font} dir={word.dir ?? 'ltr'} height={0.12} color={i % 2 ? '#c4b5fd' : '#7ff0ff'} glow={10} />
            </Billboard>
          )
        })}
      </group>
    </group>
  )
}
