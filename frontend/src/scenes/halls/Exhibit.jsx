import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshBasicMaterial } from 'three'
import { CanvasLabel } from '../core/CanvasLabel'
import { labelFont } from '../core/fonts'
import { neon } from '../core/neon'
import { MODELS } from '../artifacts/models'

const GOLD = '#e9b949'
const VIOLET = '#8b5cf6'
const PEDESTAL_HEIGHT = 1
const MODEL_Y = 1.95

/**
 * One exhibit (EF-08), like in a real museum: a lit glass pedestal, the
 * object floating above it, its name and year. Historical objects are
 * marked in gold; imagined ones carry a violet "Projection imaginée" label.
 * Lights up when focused; a click (not a drag) opens its card.
 */
export function Exhibit({ exhibit, name, fictionLabel, lang, dir, focused, reducedMotion, mobile, onHover, onSelect }) {
  // Phones: bigger labels, readable on a small screen.
  const labelScale = mobile ? 1.5 : 1
  const { artifact } = exhibit
  const fiction = artifact.type === 'fiction'
  const accent = fiction ? VIOLET : GOLD
  const Model = MODELS[artifact.model]
  const spin = useRef(null)
  const halo = useRef(null)

  // Shared rim material, so its brightness can follow the focus.
  const rim = useMemo(() => new MeshBasicMaterial({ color: neon(accent, 1.6), toneMapped: false }), [accent])
  useEffect(() => () => rim.dispose(), [rim])
  const glow = useRef(1)

  useFrame((_, delta) => {
    const target = focused ? 2.4 : 1
    glow.current += (target - glow.current) * Math.min(1, delta * 6)
    rim.color.set(accent).multiplyScalar(1.6 * glow.current)
    halo.current.material.opacity = 0.15 + (glow.current - 1) * 0.2
    if (!reducedMotion) spin.current.rotation.y += delta * (focused ? 0.5 : 0.25)
  })

  const handleClick = (event) => {
    if (event.delta > 6) return // a drag to look around, not a click
    event.stopPropagation()
    onSelect(artifact.id)
  }

  return (
    <group position={[exhibit.x, 0, exhibit.z]} rotation-y={exhibit.rotationY}>
      <group
        onPointerOver={(event) => {
          event.stopPropagation()
          onHover(artifact.id)
        }}
        onPointerOut={() => onHover(null)}
        onClick={handleClick}
      >
        {/* Pedestal */}
        <mesh position-y={PEDESTAL_HEIGHT / 2}>
          <cylinderGeometry args={[0.55, 0.65, PEDESTAL_HEIGHT, 48]} />
          <meshStandardMaterial color="#141033" roughness={0.25} metalness={0.8} />
        </mesh>
        <mesh position-y={PEDESTAL_HEIGHT + 0.01} rotation-x={-Math.PI / 2} material={rim}>
          <ringGeometry args={[0.44, 0.52, 64]} />
        </mesh>
        <mesh position-y={0.08} rotation-x={Math.PI / 2} material={rim}>
          <torusGeometry args={[0.66, 0.012, 6, 64]} />
        </mesh>
        {/* Soft glow disc under the object */}
        <mesh ref={halo} position-y={PEDESTAL_HEIGHT + 0.02} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.44, 48]} />
          <meshBasicMaterial color={neon(accent, 1.2)} transparent opacity={0.15} depthWrite={false} toneMapped={false} />
        </mesh>

        {/* The object */}
        <group position-y={MODEL_Y} scale={0.95}>
          <group ref={spin}>{Model && <Model animate={!reducedMotion} />}</group>
        </group>
        {/* Invisible, generous hit area: easier to tap on a phone. */}
        <mesh position-y={MODEL_Y - 0.3}>
          <cylinderGeometry args={[0.8, 0.8, 2.6, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>

      {/* Labels */}
      <group position-y={2.95} scale={labelScale}>
        <CanvasLabel text={String(artifact.year)} font={labelFont('tech')} color={accent} height={0.2} glow={10} position={[0, 0.1, 0]} />
        <CanvasLabel text={name} font={labelFont('display', lang)} dir={dir} height={0.24} position={[0, 0.4, 0]} />
      </group>
      {fiction && (
        <CanvasLabel text={fictionLabel} font={labelFont('display', lang)} dir={dir} color="#c4b5fd" height={0.16} glow={10} position={[0, 0.55, 0.7]} />
      )}
      <pointLight position={[0, 2.6, 0.8]} color={accent} intensity={focused ? 7 : 3} distance={5} decay={1.8} />
    </group>
  )
}
