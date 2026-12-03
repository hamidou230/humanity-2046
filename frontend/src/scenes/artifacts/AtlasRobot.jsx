import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { neon } from '../core/neon'

/**
 * Atlas (2013): Boston Dynamics' humanoid robot built for the DARPA
 * Robotics Challenge — hydraulic limbs, sensor head, walking on rubble.
 */
export function AtlasRobot({ animate = true }) {
  const legL = useRef(null)
  const legR = useRef(null)
  const armL = useRef(null)
  const armR = useRef(null)
  const body = useRef(null)
  useFrame(({ clock }) => {
    const t = animate ? clock.elapsedTime * 2 : 0
    const s = Math.sin(t) * 0.35
    legL.current.rotation.x = s
    legR.current.rotation.x = -s
    armL.current.rotation.x = -s * 0.8
    armR.current.rotation.x = s * 0.8
    body.current.position.y = Math.abs(Math.cos(t)) * 0.02
  })
  const metal = <meshStandardMaterial color="#9ca3af" metalness={0.85} roughness={0.3} />
  const dark = <meshStandardMaterial color="#1f2937" metalness={0.7} roughness={0.4} />
  const blue = <meshStandardMaterial color="#1d4ed8" metalness={0.5} roughness={0.4} />
  const leg = (
    <>
      <mesh position-y={-0.17}>
        <boxGeometry args={[0.1, 0.32, 0.12]} />
        {metal}
      </mesh>
      <mesh position-y={-0.5}>
        <boxGeometry args={[0.08, 0.32, 0.1]} />
        {dark}
      </mesh>
      <mesh position={[0, -0.68, 0.04]}>
        <boxGeometry args={[0.11, 0.04, 0.2]} />
        {dark}
      </mesh>
    </>
  )
  const arm = (
    <>
      <mesh position-y={-0.14}>
        <boxGeometry args={[0.08, 0.26, 0.09]} />
        {metal}
      </mesh>
      <mesh position-y={-0.4}>
        <boxGeometry args={[0.07, 0.24, 0.08]} />
        {dark}
      </mesh>
      <mesh position-y={-0.55}>
        <sphereGeometry args={[0.05, 12, 8]} />
        {dark}
      </mesh>
    </>
  )
  return (
    <group position-y={-0.05} scale={0.95}>
      {/* Rubble */}
      <mesh position={[0.25, -0.74, 0.15]} rotation={[0.3, 0.5, 0.2]}>
        <boxGeometry args={[0.18, 0.1, 0.14]} />
        <meshStandardMaterial color="#78716c" roughness={1} />
      </mesh>
      <group ref={body}>
        <group ref={legL} position={[0.09, 0, 0]}>
          {leg}
        </group>
        <group ref={legR} position={[-0.09, 0, 0]}>
          {leg}
        </group>
        <mesh position-y={0.06}>
          <boxGeometry args={[0.28, 0.12, 0.16]} />
          {dark}
        </mesh>
        <mesh position-y={0.32}>
          <boxGeometry args={[0.36, 0.38, 0.22]} />
          {blue}
        </mesh>
        <mesh position={[0, 0.34, 0.115]}>
          <boxGeometry args={[0.18, 0.18, 0.02]} />
          {metal}
        </mesh>
        <group ref={armL} position={[0.24, 0.48, 0]}>
          {arm}
        </group>
        <group ref={armR} position={[-0.24, 0.48, 0]}>
          {arm}
        </group>
        {/* Sensor head */}
        <mesh position-y={0.6}>
          <boxGeometry args={[0.14, 0.14, 0.16]} />
          {dark}
        </mesh>
        <mesh position={[0, 0.6, 0.085]}>
          <boxGeometry args={[0.1, 0.035, 0.01]} />
          <meshBasicMaterial color={neon('#2ee6ff', 2.4)} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}
