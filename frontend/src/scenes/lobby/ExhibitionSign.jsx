import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasLabel } from '../core/CanvasLabel'
import { labelFont } from '../core/fonts'
import { neon } from '../core/neon'
import { EXHIBITION_SIGN } from './layout'

const GOLD = '#e9b949'
const WIDTH = 3.4
const HEIGHT = 1.35

/**
 * Sign of the temporary exhibition in the lobby (§6.1: « signalée comme
 * exposition temporaire dans le hall »): a holographic panel on a post,
 * with a small spinning "curiosity" above it. Clicking it opens the
 * exhibition. The DOM overlay offers the same link (phones, keyboard).
 */
export function ExhibitionSign({ t, lang, dir, reducedMotion, mobile, onOpen, onHover }) {
  const gem = useRef(null)
  const labelScale = mobile ? 1.25 : 1

  useFrame((state, delta) => {
    if (reducedMotion || !gem.current) return
    gem.current.rotation.y += delta * 0.8
    gem.current.rotation.x += delta * 0.3
    gem.current.position.y = HEIGHT + 2.15 + Math.sin(state.clock.elapsedTime * 1.4) * 0.08
  })

  const handleClick = (event) => {
    if (event.delta > 6) return
    event.stopPropagation()
    onOpen()
  }

  return (
    <group position={[EXHIBITION_SIGN.x, 0, EXHIBITION_SIGN.z]} rotation-y={EXHIBITION_SIGN.rotationY}>
      <group
        onClick={handleClick}
        onPointerOver={(event) => {
          event.stopPropagation()
          onHover(true)
        }}
        onPointerOut={() => onHover(false)}
      >
        {/* Post and base */}
        <mesh position={[0, 0.75, -0.05]}>
          <cylinderGeometry args={[0.05, 0.07, 1.5, 12]} />
          <meshStandardMaterial color="#121e45" roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0.04, -0.05]}>
          <cylinderGeometry args={[0.45, 0.5, 0.08, 32]} />
          <meshStandardMaterial color="#121e45" roughness={0.4} metalness={0.8} />
        </mesh>

        {/* Panel */}
        <group position={[0, 1.5 + HEIGHT / 2, 0]} scale={labelScale}>
          <mesh>
            <planeGeometry args={[WIDTH, HEIGHT]} />
            <meshBasicMaterial color="#0b1230" transparent opacity={0.78} />
          </mesh>
          {/* Neon frame */}
          {[
            [0, HEIGHT / 2, WIDTH, 0.03],
            [0, -HEIGHT / 2, WIDTH, 0.03],
            [-WIDTH / 2, 0, 0.03, HEIGHT],
            [WIDTH / 2, 0, 0.03, HEIGHT],
          ].map(([x, y, w, h]) => (
            <mesh key={`${x}-${y}`} position={[x, y, 0.01]}>
              <planeGeometry args={[w, h]} />
              <meshBasicMaterial color={neon(GOLD, 2.2)} toneMapped={false} />
            </mesh>
          ))}
          <CanvasLabel text={t('exhibition.sign').toUpperCase()} font={lang === 'ar' ? labelFont('display', lang) : labelFont('tech')} dir={dir} color={GOLD} height={0.13} glow={10} position={[0, 0.38, 0.02]} />
          <CanvasLabel text={t('exhibition.signTitle')} font={labelFont('display', lang)} dir={dir} height={0.22} position={[0, 0.02, 0.02]} />
          <CanvasLabel text={dir === 'rtl' ? t('exhibition.visit') : `${t('exhibition.visit')} →`} font={labelFont('display', lang)} dir={dir} color="#a9b4d6" height={0.12} position={[0, -0.4, 0.02]} />
        </group>
      </group>

      {/* A small spinning curiosity above the sign */}
      <mesh ref={gem} position={[0, HEIGHT + 2.15, 0]}>
        <icosahedronGeometry args={[0.22, 0]} />
        <meshBasicMaterial color={neon(GOLD, 2.6)} wireframe toneMapped={false} />
      </mesh>
      <pointLight position={[0, 2.2, 0.8]} color={GOLD} intensity={2.5} distance={5} decay={1.8} />
    </group>
  )
}
