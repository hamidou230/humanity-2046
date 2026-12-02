import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, QuadraticBezierCurve3, Vector3 } from 'three'
import { neon } from '../core/neon'

const TOKENS = 7
const WIDTH = 1.5
const TOP = 0.6
const BOTTOM = -0.6
const SEGMENTS = 16

const tokenX = (i) => -WIDTH / 2 + (i / (TOKENS - 1)) * WIDTH

/**
 * The Transformer (2017): "attention" drawn as light. Two rows of tokens
 * (the words of a sentence); each word of the top row is linked to every
 * word of the bottom row, and the active word's links light up with
 * different strengths (its attention weights). Illustrative weights.
 */
export function AttentionSculpture({ animate = true }) {
  const lines = useRef([])
  const tokens = useRef([])

  // One curve set per top token: links to all bottom tokens.
  const groups = useMemo(
    () =>
      Array.from({ length: TOKENS }, (_, i) => {
        const positions = []
        const colors = []
        const base = new Color(i % 2 ? '#8b5cf6' : '#2ee6ff').multiplyScalar(2.2)
        for (let j = 0; j < TOKENS; j += 1) {
          const from = new Vector3(tokenX(i), TOP - 0.08, 0)
          const to = new Vector3(tokenX(j), BOTTOM + 0.08, 0)
          const control = new Vector3((from.x + to.x) / 2, 0, 0.45 + Math.abs(i - j) * 0.05)
          const points = new QuadraticBezierCurve3(from, control, to).getPoints(SEGMENTS)
          // Strong links to itself and to close words, a few long-range ones.
          const weight = Math.min(1, Math.exp(-Math.abs(i - j) * 0.9) + ((i * 3 + j * 5) % 7 === 0 ? 0.6 : 0))
          const [r, g, b] = [base.r * weight, base.g * weight, base.b * weight]
          for (let k = 0; k < SEGMENTS; k += 1) {
            positions.push(...points[k].toArray(), ...points[k + 1].toArray())
            colors.push(r, g, b, r, g, b)
          }
        }
        return { positions: new Float32Array(positions), colors: new Float32Array(colors) }
      }),
    [],
  )

  useFrame(({ clock }) => {
    const t = animate ? clock.elapsedTime : 0
    const active = Math.floor(t / 1.4) % TOKENS
    lines.current.forEach((line, i) => {
      if (!line) return
      const target = i === active ? 0.95 : 0.12
      line.material.opacity += (target - line.material.opacity) * 0.08
    })
    tokens.current.forEach((token, i) => {
      if (!token) return
      const target = i === active ? 1.35 : 1
      token.scale.setScalar(token.scale.x + (target - token.scale.x) * 0.1)
    })
  })

  return (
    <group>
      {groups.map((group, i) => (
        <lineSegments key={i} ref={(el) => (lines.current[i] = el)}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[group.positions, 3]} />
            <bufferAttribute attach="attributes-color" args={[group.colors, 3]} />
          </bufferGeometry>
          <lineBasicMaterial
            vertexColors
            transparent
            opacity={0.12}
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </lineSegments>
      ))}
      {Array.from({ length: TOKENS }, (_, i) => (
        <group key={i}>
          <mesh ref={(el) => (tokens.current[i] = el)} position={[tokenX(i), TOP, 0]}>
            <boxGeometry args={[0.13, 0.13, 0.13]} />
            <meshBasicMaterial color={neon('#2ee6ff', 2.2)} toneMapped={false} />
          </mesh>
          <mesh position={[tokenX(i), BOTTOM, 0]}>
            <boxGeometry args={[0.13, 0.13, 0.13]} />
            <meshBasicMaterial color={neon('#e9b949', 1.8)} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
