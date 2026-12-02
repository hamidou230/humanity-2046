import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { neon } from '../core/neon'

const SIZE = 1.5
const LINES = 19
const STEP = (SIZE * 0.9) / (LINES - 1)

// Deterministic pseudo-random generator: the same stones on every visit.
function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/**
 * AlphaGo (2016): a 19×19 Go board in play, with one glowing stone for the
 * machine's latest move. Illustrative position (not a real game record).
 */
export function GoBoard({ animate = true }) {
  const glow = useRef(null)

  const grid = useMemo(() => {
    const half = (STEP * (LINES - 1)) / 2
    const points = []
    for (let i = 0; i < LINES; i += 1) {
      const p = -half + i * STEP
      points.push(-half, 0, p, half, 0, p, p, 0, -half, p, 0, half)
    }
    return new Float32Array(points)
  }, [])

  const stones = useMemo(() => {
    const random = seeded(2016)
    const taken = new Set()
    const list = []
    while (list.length < 46) {
      // Stones gather in clusters, like a real middle game.
      const cx = Math.floor(random() * 3) * 6 + 3
      const cz = Math.floor(random() * 3) * 6 + 3
      const x = Math.min(LINES - 1, Math.max(0, cx + Math.round((random() - 0.5) * 7)))
      const z = Math.min(LINES - 1, Math.max(0, cz + Math.round((random() - 0.5) * 7)))
      const key = `${x},${z}`
      if (taken.has(key)) continue
      taken.add(key)
      list.push({ x: (x - (LINES - 1) / 2) * STEP, z: (z - (LINES - 1) / 2) * STEP, black: list.length % 2 === 0 })
    }
    return list
  }, [])

  useFrame(({ clock }) => {
    if (!animate) return
    const pulse = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 3)
    glow.current.scale.setScalar(1 + pulse * 0.6)
    glow.current.material.opacity = 0.35 + pulse * 0.4
  })

  return (
    <group rotation-x={0.45}>
      {/* Board */}
      <mesh position-y={-0.07}>
        <boxGeometry args={[SIZE, 0.12, SIZE]} />
        <meshStandardMaterial color="#8a6030" roughness={0.55} metalness={0.1} emissive="#3a2208" emissiveIntensity={0.4} />
      </mesh>
      <lineSegments position-y={0.002}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[grid, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#2a1a08" />
      </lineSegments>

      {stones.map((stone) => (
        <mesh key={`${stone.x},${stone.z}`} position={[stone.x, 0.018, stone.z]} scale={[1, 0.45, 1]}>
          <sphereGeometry args={[STEP * 0.46, 20, 12]} />
          <meshStandardMaterial color={stone.black ? '#111318' : '#eef0f4'} roughness={0.25} metalness={0.1} />
        </mesh>
      ))}

      {/* The machine's latest move */}
      <group position={[STEP * 2, 0.02, -STEP * 3]}>
        <mesh scale={[1, 0.45, 1]}>
          <sphereGeometry args={[STEP * 0.46, 20, 12]} />
          <meshBasicMaterial color={neon('#2ee6ff', 2.4)} toneMapped={false} />
        </mesh>
        <mesh ref={glow} rotation-x={-Math.PI / 2} position-y={0.005}>
          <ringGeometry args={[STEP * 0.55, STEP * 0.75, 32]} />
          <meshBasicMaterial color={neon('#2ee6ff', 2)} transparent opacity={0.6} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}
