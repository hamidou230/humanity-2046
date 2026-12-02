import { useLayoutEffect, useMemo, useRef } from 'react'
import { Grid, MeshReflectorMaterial, Sparkles, Stars } from '@react-three/drei'
import { BackSide, Object3D } from 'three'
import { neon } from '../core/neon'
import { DOORS, ROOM_RADIUS, WALL_HEIGHT } from './layout'

const RIB_COUNT = 72
const DOOR_CLEARANCE = 0.14 // rad: no wall rib in front of a door

function NeonRing({ radius, y, color, intensity = 2.5, thickness = 0.035 }) {
  return (
    <mesh position={[0, y, 0]} rotation-x={Math.PI / 2}>
      <torusGeometry args={[radius, thickness, 6, 192]} />
      <meshBasicMaterial color={neon(color, intensity)} toneMapped={false} />
    </mesh>
  )
}

/**
 * Rotunda: reflective floor (desktop), wall with light ribs and neon bands,
 * open ceiling onto the stars, floating particles.
 */
export function LobbyRoom({ reducedMotion, lowPower }) {
  const ribs = useRef(null)

  const ribAngles = useMemo(() => {
    const angles = []
    for (let i = 0; i < RIB_COUNT; i += 1) {
      const angle = (i / RIB_COUNT) * Math.PI * 2
      const nearDoor = DOORS.some((door) => Math.abs(Math.atan2(Math.sin(angle - door.angle), Math.cos(angle - door.angle))) < DOOR_CLEARANCE)
      if (!nearDoor) angles.push(angle)
    }
    return angles
  }, [])

  // Instanced mesh: all ribs in a single draw call.
  useLayoutEffect(() => {
    const dummy = new Object3D()
    ribAngles.forEach((angle, i) => {
      dummy.position.set(Math.sin(angle) * (ROOM_RADIUS + 0.15), WALL_HEIGHT / 2, Math.cos(angle) * (ROOM_RADIUS + 0.15))
      dummy.rotation.set(0, angle, 0)
      dummy.updateMatrix()
      ribs.current.setMatrixAt(i, dummy.matrix)
    })
    ribs.current.instanceMatrix.needsUpdate = true
  }, [ribAngles])

  return (
    <group>
      {/* Floor: real reflections on desktop, glossy material on low-power devices */}
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[ROOM_RADIUS + 0.6, 96]} />
        {lowPower ? (
          <meshStandardMaterial color="#050913" roughness={0.3} metalness={0.7} />
        ) : (
          <MeshReflectorMaterial
            resolution={512}
            blur={[400, 120]}
            mixBlur={1}
            mixStrength={18}
            mixContrast={1}
            roughness={0.9}
            depthScale={1.1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#050913"
            metalness={0.6}
          />
        )}
      </mesh>
      <Grid
        position={[0, 0.012, 0]}
        args={[ROOM_RADIUS * 2, ROOM_RADIUS * 2]}
        cellSize={1}
        cellThickness={0.4}
        cellColor="#0f1b3d"
        sectionSize={4}
        sectionThickness={0.8}
        sectionColor="#155a74"
        fadeDistance={30}
        fadeStrength={1.6}
      />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
        <ringGeometry args={[ROOM_RADIUS - 0.1, ROOM_RADIUS, 192]} />
        <meshBasicMaterial color={neon('#2ee6ff', 2.2)} toneMapped={false} />
      </mesh>

      {/* Wall */}
      <mesh position={[0, WALL_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[ROOM_RADIUS + 0.4, ROOM_RADIUS + 0.4, WALL_HEIGHT, 96, 1, true]} />
        <meshStandardMaterial color="#0a1230" roughness={0.7} metalness={0.4} side={BackSide} />
      </mesh>
      <instancedMesh ref={ribs} args={[undefined, undefined, ribAngles.length]}>
        <boxGeometry args={[0.05, WALL_HEIGHT, 0.05]} />
        <meshBasicMaterial color={neon('#1fa6c9', 1.1)} toneMapped={false} />
      </instancedMesh>
      <NeonRing radius={ROOM_RADIUS + 0.12} y={0.55} color="#2ee6ff" intensity={1.6} thickness={0.02} />
      <NeonRing radius={ROOM_RADIUS + 0.12} y={6.4} color="#8b5cf6" intensity={1.8} thickness={0.025} />

      {/* Ceiling rim, open onto space */}
      <NeonRing radius={ROOM_RADIUS + 0.25} y={WALL_HEIGHT} color="#8b5cf6" intensity={3} thickness={0.07} />
      <Stars radius={70} depth={30} count={lowPower ? 1500 : 3000} factor={3.5} fade speed={reducedMotion ? 0 : 0.3} />

      <Sparkles
        count={lowPower ? 40 : 110}
        scale={[ROOM_RADIUS * 1.6, 7, ROOM_RADIUS * 1.6]}
        position={[0, 3.8, 0]}
        size={2.4}
        speed={reducedMotion ? 0 : 0.2}
        color={neon('#2ee6ff', 2)}
        opacity={0.7}
      />
    </group>
  )
}
