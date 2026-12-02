import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { AdditiveBlending, DoubleSide } from 'three'
import { neon } from '../core/neon'

const WIDTH = 1.3
const HEIGHT = 1.5

// Chat bubbles: side (-1 = visitor, 1 = assistant), y, number of text lines, width.
const BUBBLES = [
  { side: -1, y: 0.5, lines: 1, width: 0.62 },
  { side: 1, y: 0.18, lines: 3, width: 0.86 },
  { side: -1, y: -0.18, lines: 1, width: 0.5 },
  { side: 1, y: -0.47, lines: 2, width: 0.8 },
]

/**
 * ChatGPT (2022): a holographic chat window — a question, an answer, a new
 * question and the assistant "typing". Generic shapes, no brand logo.
 */
export function ChatHologram({ animate = true }) {
  const dots = useRef([])

  useFrame(({ clock }) => {
    const t = animate ? clock.elapsedTime : 0
    dots.current.forEach((dot, i) => {
      if (dot) dot.position.y = -0.62 + Math.max(0, Math.sin(t * 6 - i * 0.7)) * 0.04
    })
  })

  return (
    <group>
      {/* Glass screen with a glowing frame */}
      <mesh position-z={-0.03}>
        <planeGeometry args={[WIDTH, HEIGHT]} />
        <meshBasicMaterial side={DoubleSide} color="#2ee6ff" transparent opacity={0.07} depthWrite={false} blending={AdditiveBlending} />
      </mesh>
      {[
        [0, HEIGHT / 2, WIDTH, 0.012],
        [0, -HEIGHT / 2, WIDTH, 0.012],
        [-WIDTH / 2, 0, 0.012, HEIGHT],
        [WIDTH / 2, 0, 0.012, HEIGHT],
      ].map(([x, y, w, h]) => (
        <mesh key={`${x},${y}`} position={[x, y, -0.02]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial side={DoubleSide} color={neon('#2ee6ff', 2.4)} toneMapped={false} />
        </mesh>
      ))}
      {/* Title bar */}
      <mesh position={[0, HEIGHT / 2 - 0.08, -0.015]}>
        <planeGeometry args={[WIDTH, 0.16]} />
        <meshBasicMaterial side={DoubleSide} color="#2ee6ff" transparent opacity={0.16} depthWrite={false} />
      </mesh>

      {BUBBLES.map((bubble) => {
        const x = bubble.side * (WIDTH / 2 - 0.08 - bubble.width / 2)
        const height = 0.07 + bubble.lines * 0.07
        const assistant = bubble.side > 0
        return (
          <group key={bubble.y} position={[x, bubble.y, 0]}>
            <RoundedBox args={[bubble.width, height, 0.03]} radius={0.03} smoothness={3}>
              <meshBasicMaterial
                side={DoubleSide}
                color={assistant ? '#8b5cf6' : '#2ee6ff'}
                transparent
                opacity={assistant ? 0.35 : 0.28}
                depthWrite={false}
              />
            </RoundedBox>
            {/* Text lines */}
            {Array.from({ length: bubble.lines }, (_, i) => (
              <mesh key={i} position={[-bubble.width * 0.04 * (i % 2), height / 2 - 0.07 - i * 0.07, 0.02]}>
                <planeGeometry args={[bubble.width * (i === bubble.lines - 1 && i > 0 ? 0.55 : 0.78), 0.022]} />
                <meshBasicMaterial side={DoubleSide} color={neon('#f4f7ff', 1.3)} toneMapped={false} />
              </mesh>
            ))}
          </group>
        )
      })}

      {/* Assistant typing */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => (dots.current[i] = el)} position={[WIDTH / 2 - 0.42 + i * 0.07, -0.62, 0.02]}>
          <circleGeometry args={[0.022, 16]} />
          <meshBasicMaterial side={DoubleSide} color={neon('#8b5cf6', 3)} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
