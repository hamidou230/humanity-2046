import { useLayoutEffect, useMemo, useRef } from 'react'
import { MeshReflectorMaterial, Sparkles, Stars } from '@react-three/drei'
import { BackSide, Object3D } from 'three'
import { neon } from '../core/neon'
import { NebulaSky } from '../core/NebulaSky'
import { GlassDome } from './GlassDome'
import { DOORS, ROOM_RADIUS, TIMELINE_RADIUS, WALL_HEIGHT } from './layout'

const PILASTER_COUNT = 30
const DOOR_CLEARANCE = 0.2 // rad: no pilaster in front of a door
const INLAY_RADII = [TIMELINE_RADIUS + 1.1, 9.5, ROOM_RADIUS - 0.7]
const RADIAL_LINES = 24
const GOLD = '#e9b949'

function GoldRing({ radius, width = 0.03, intensity = 1.1 }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.015, 0]}>
      <ringGeometry args={[radius - width, radius, 192]} />
      <meshBasicMaterial color={neon(GOLD, intensity)} toneMapped={false} />
    </mesh>
  )
}

/** Floor inlays: thin gold radial lines between the inner and middle rings. */
function RadialInlays() {
  const lines = useRef(null)
  const inner = INLAY_RADII[0]
  const outer = INLAY_RADII[1]
  useLayoutEffect(() => {
    const dummy = new Object3D()
    for (let i = 0; i < RADIAL_LINES; i += 1) {
      const angle = (i / RADIAL_LINES) * Math.PI * 2
      const r = (inner + outer) / 2
      dummy.position.set(Math.sin(angle) * r, 0.014, Math.cos(angle) * r)
      dummy.rotation.set(-Math.PI / 2, 0, angle)
      dummy.updateMatrix()
      lines.current.setMatrixAt(i, dummy.matrix)
    }
    lines.current.instanceMatrix.needsUpdate = true
  }, [inner, outer])
  return (
    <instancedMesh ref={lines} args={[undefined, undefined, RADIAL_LINES]}>
      <planeGeometry args={[0.02, outer - inner]} />
      <meshBasicMaterial color={neon(GOLD, 0.45)} toneMapped={false} />
    </instancedMesh>
  )
}

/**
 * "Cosmic observatory" rotunda: polished black glass floor with gold inlays,
 * a low dark wall with pilasters and a gold cornice, a glass dome opening
 * onto a nebula sky, and slow golden dust.
 */
export function LobbyRoom({ reducedMotion, lowPower }) {
  const pilasters = useRef(null)

  const pilasterAngles = useMemo(() => {
    const angles = []
    for (let i = 0; i < PILASTER_COUNT; i += 1) {
      const angle = ((i + 0.5) / PILASTER_COUNT) * Math.PI * 2
      const nearDoor = DOORS.some((door) => Math.abs(Math.atan2(Math.sin(angle - door.angle), Math.cos(angle - door.angle))) < DOOR_CLEARANCE)
      if (!nearDoor) angles.push(angle)
    }
    return angles
  }, [])

  useLayoutEffect(() => {
    const dummy = new Object3D()
    pilasterAngles.forEach((angle, i) => {
      dummy.position.set(Math.sin(angle) * (ROOM_RADIUS + 0.1), WALL_HEIGHT / 2, Math.cos(angle) * (ROOM_RADIUS + 0.1))
      dummy.rotation.set(0, angle, 0)
      dummy.updateMatrix()
      pilasters.current.setMatrixAt(i, dummy.matrix)
    })
    pilasters.current.instanceMatrix.needsUpdate = true
  }, [pilasterAngles])

  return (
    <group>
      <NebulaSky reducedMotion={reducedMotion} />
      <Stars radius={70} depth={30} count={lowPower ? 1500 : 3500} factor={3} fade speed={reducedMotion ? 0 : 0.2} />

      {/* Floor: polished black glass (real reflections on desktop) */}
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[ROOM_RADIUS + 0.6, 128]} />
        {lowPower ? (
          <meshStandardMaterial color="#05081a" roughness={0.6} metalness={0.6} />
        ) : (
          <MeshReflectorMaterial
            resolution={512}
            blur={[200, 60]}
            mixBlur={0.8}
            mixStrength={28}
            mixContrast={1.1}
            roughness={0.55}
            depthScale={1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#03050b"
            metalness={0.7}
          />
        )}
      </mesh>
      {INLAY_RADII.map((radius) => (
        <GoldRing key={radius} radius={radius} />
      ))}
      <RadialInlays />

      {/* Low wall with pilasters and a gold cornice */}
      <mesh position={[0, WALL_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[ROOM_RADIUS + 0.4, ROOM_RADIUS + 0.4, WALL_HEIGHT, 128, 1, true]} />
        <meshStandardMaterial color="#1a2a5c" emissive="#0d1838" emissiveIntensity={0.6} roughness={0.7} metalness={0.3} side={BackSide} />
      </mesh>
      <instancedMesh ref={pilasters} args={[undefined, undefined, pilasterAngles.length]}>
        <boxGeometry args={[0.55, WALL_HEIGHT, 0.3]} />
        <meshStandardMaterial color="#24366e" emissive="#101c40" emissiveIntensity={0.5} roughness={0.5} metalness={0.5} />
      </instancedMesh>
      <mesh position={[0, WALL_HEIGHT, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[ROOM_RADIUS + 0.2, 0.09, 8, 192]} />
        <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.6} roughness={0.3} metalness={1} />
      </mesh>
      {/* Soft cyan light line at the foot of the wall */}
      <mesh position={[0, 0.25, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[ROOM_RADIUS - 0.05, 0.015, 6, 192]} />
        <meshBasicMaterial color={neon('#2ee6ff', 1.4)} toneMapped={false} />
      </mesh>

      <GlassDome />

      <Sparkles
        count={lowPower ? 35 : 80}
        scale={[ROOM_RADIUS * 1.6, 8, ROOM_RADIUS * 1.6]}
        position={[0, 4, 0]}
        size={2}
        speed={reducedMotion ? 0 : 0.15}
        color={neon(GOLD, 1.6)}
        opacity={0.6}
      />
    </group>
  )
}
