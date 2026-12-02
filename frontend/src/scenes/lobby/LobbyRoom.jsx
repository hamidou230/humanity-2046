import { useLayoutEffect, useMemo, useRef } from 'react'
import { Grid, Sparkles, Stars } from '@react-three/drei'
import { BackSide, Object3D } from 'three'
import { DOORS, ROOM_RADIUS, WALL_HEIGHT } from './layout'

const RIB_COUNT = 60
const DOOR_CLEARANCE = 0.13 // rad: no wall rib in front of a door

/** Floor, rotunda wall with light ribs, open ceiling onto the stars, floating particles. */
export function LobbyRoom({ reducedMotion, lowPower }) {
  const ribs = useRef(null)

  const ribAngles = useMemo(() => {
    const angles = []
    for (let i = 0; i < RIB_COUNT; i += 1) {
      const angle = (i / RIB_COUNT) * Math.PI * 2
      const nearDoor = DOORS.some((door) => {
        const diff = Math.atan2(Math.sin(angle - door.angle), Math.cos(angle - door.angle))
        return Math.abs(diff) < DOOR_CLEARANCE
      })
      if (!nearDoor) angles.push(angle)
    }
    return angles
  }, [])

  // Instanced mesh: all ribs are drawn in a single draw call.
  useLayoutEffect(() => {
    const dummy = new Object3D()
    ribAngles.forEach((angle, i) => {
      dummy.position.set(Math.sin(angle) * (ROOM_RADIUS + 0.1), WALL_HEIGHT / 2, Math.cos(angle) * (ROOM_RADIUS + 0.1))
      dummy.rotation.set(0, angle, 0)
      dummy.updateMatrix()
      ribs.current.setMatrixAt(i, dummy.matrix)
    })
    ribs.current.instanceMatrix.needsUpdate = true
  }, [ribAngles])

  return (
    <group>
      {/* Floor */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow={false}>
        <circleGeometry args={[ROOM_RADIUS + 0.6, 96]} />
        <meshStandardMaterial color="#060a16" roughness={0.35} metalness={0.6} />
      </mesh>
      <Grid
        position={[0, 0.01, 0]}
        args={[ROOM_RADIUS * 2, ROOM_RADIUS * 2]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#14214a"
        sectionSize={4}
        sectionThickness={1}
        sectionColor="#1d5f7a"
        fadeDistance={34}
        fadeStrength={1.4}
      />
      {/* Glowing ring at the foot of the wall */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
        <ringGeometry args={[ROOM_RADIUS - 0.12, ROOM_RADIUS, 128]} />
        <meshBasicMaterial color="#2ee6ff" transparent opacity={0.55} toneMapped={false} />
      </mesh>

      {/* Wall */}
      <mesh position={[0, WALL_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[ROOM_RADIUS + 0.4, ROOM_RADIUS + 0.4, WALL_HEIGHT, 96, 1, true]} />
        <meshStandardMaterial color="#0a1230" roughness={0.85} metalness={0.2} side={BackSide} />
      </mesh>
      <instancedMesh ref={ribs} args={[undefined, undefined, ribAngles.length]}>
        <boxGeometry args={[0.08, WALL_HEIGHT, 0.08]} />
        <meshBasicMaterial color="#1a6c8c" toneMapped={false} />
      </instancedMesh>

      {/* Ceiling rim, open onto space */}
      <mesh position={[0, WALL_HEIGHT, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[ROOM_RADIUS + 0.2, 0.08, 8, 128]} />
        <meshBasicMaterial color="#8b5cf6" toneMapped={false} />
      </mesh>
      <Stars radius={70} depth={30} count={lowPower ? 1200 : 2500} factor={3} fade speed={reducedMotion ? 0 : 0.4} />

      <Sparkles
        count={lowPower ? 40 : 90}
        scale={[ROOM_RADIUS * 1.6, 6, ROOM_RADIUS * 1.6]}
        position={[0, 3.5, 0]}
        size={2.2}
        speed={reducedMotion ? 0 : 0.25}
        color="#2ee6ff"
        opacity={0.6}
      />
    </group>
  )
}
