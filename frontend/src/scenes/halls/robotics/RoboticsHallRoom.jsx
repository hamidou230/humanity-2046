import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { BackSide } from 'three'
import { neon } from '../../core/neon'
import { Hotspot } from '../Hotspot'
import { WallStrips } from '../WallStrips'
import { useFaceVisitor, useShaderTime } from '../shared'
import { ARMS, ROBOT_POINTS } from './layout'

const AMBER = '#f59e0b'

/* Workshop floor: concrete, amber grid, hazard stripes around the robot. */
const floorVertex = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const floorFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vPos;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    float r = length(vPos);
    float n = noise(vPos * 1.5) * 0.5 + noise(vPos * 6.0) * 0.5;
    vec3 color = mix(vec3(0.07, 0.065, 0.06), vec3(0.13, 0.12, 0.11), n);
    // Amber grid with a slow scan.
    vec2 g = abs(fract(vPos / 2.0) - 0.5);
    float grid = smoothstep(0.012, 0.0, 0.5 - max(g.x, g.y));
    float scan = pow(0.5 + 0.5 * sin(vPos.x * 0.4 + uTime * 0.8), 20.0);
    color += vec3(1.0, 0.55, 0.1) * grid * (0.1 + scan * 0.6);
    // Hazard ring: yellow and black diagonal stripes.
    float ring = step(1.9, r) * step(r, 2.25);
    float stripe = step(0.5, fract((vPos.x + vPos.y) * 2.2));
    color = mix(color, mix(vec3(0.05), vec3(0.95, 0.65, 0.05), stripe), ring);
    // Painted walkway border.
    color += vec3(0.9, 0.6, 0.1) * smoothstep(0.04, 0.0, abs(r - 4.4)) * 0.6;
    gl_FragColor = vec4(color, 1.0);
  }
`

/** An industrial arm on the floor, endlessly picking and placing. */
function IndustrialArm({ arm, reducedMotion, offset }) {
  const turretRef = useRef(null)
  const shoulderRef = useRef(null)
  const elbowRef = useRef(null)
  const toolRef = useRef(null)
  useFrame(({ clock }) => {
    const t = reducedMotion ? 0 : clock.elapsedTime * 0.7 + offset
    turretRef.current.rotation.y = Math.sin(t) * 0.9
    shoulderRef.current.rotation.x = -0.4 + Math.sin(t * 2) * 0.25
    elbowRef.current.rotation.x = 1.1 + Math.sin(t * 2 + 1) * 0.3
    toolRef.current.material.color.set(AMBER).multiplyScalar(1.5 + Math.max(0, Math.sin(t * 4)) * 2)
  })
  const orange = <meshStandardMaterial color="#f97316" roughness={0.45} metalness={0.5} />
  const steel = <meshStandardMaterial color="#3f3a36" roughness={0.4} metalness={0.85} />
  return (
    // Faces the centre of the room.
    <group position={[arm.x, 0, arm.z]} rotation-y={arm.angle + Math.PI}>
      <mesh position-y={0.2}>
        <cylinderGeometry args={[0.55, 0.65, 0.4, 32]} />
        {steel}
      </mesh>
      <group ref={turretRef} position-y={0.4}>
        <mesh position-y={0.25}>
          <cylinderGeometry args={[0.35, 0.4, 0.5, 24]} />
          {orange}
        </mesh>
        <group ref={shoulderRef} position-y={0.55}>
          <mesh position={[0, 0.8, 0]}>
            <boxGeometry args={[0.28, 1.6, 0.28]} />
            {orange}
          </mesh>
          <group ref={elbowRef} position-y={1.6}>
            <mesh rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.2, 0.2, 0.36, 20]} />
              {steel}
            </mesh>
            <mesh position={[0, 0.65, 0]}>
              <boxGeometry args={[0.2, 1.3, 0.2]} />
              {orange}
            </mesh>
            <mesh ref={toolRef} position={[0, 1.36, 0]}>
              <cylinderGeometry args={[0.08, 0.04, 0.16, 12]} />
              <meshBasicMaterial color={neon(AMBER, 2)} toneMapped={false} />
            </mesh>
          </group>
        </group>
      </group>
      {/* Safety ring painted on the floor */}
      <mesh position-y={0.01} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.95, 1.05, 48]} />
        <meshBasicMaterial color={neon(AMBER, 1.2)} toneMapped={false} />
      </mesh>
    </group>
  )
}

/** Gantry crane turning slowly under the ceiling. */
function Gantry({ layout, reducedMotion }) {
  const bridgeRef = useRef(null)
  const trolleyRef = useRef(null)
  useFrame(({ clock }, delta) => {
    if (reducedMotion) return
    bridgeRef.current.rotation.y += delta * 0.05
    trolleyRef.current.position.x = Math.sin(clock.elapsedTime * 0.3) * (layout.roomRadius - 2)
  })
  const y = layout.wallHeight - 0.4
  return (
    <group>
      <mesh position-y={y} rotation-x={Math.PI / 2}>
        <torusGeometry args={[layout.roomRadius - 0.3, 0.12, 8, 160]} />
        <meshStandardMaterial color="#44403c" metalness={0.9} roughness={0.35} />
      </mesh>
      <group ref={bridgeRef} position-y={y}>
        <mesh>
          <boxGeometry args={[(layout.roomRadius - 0.3) * 2, 0.22, 0.3]} />
          <meshStandardMaterial color="#a16207" roughness={0.55} metalness={0.6} />
        </mesh>
        <group ref={trolleyRef}>
          <mesh position-y={-0.3}>
            <boxGeometry args={[0.6, 0.3, 0.6]} />
            <meshStandardMaterial color="#292524" metalness={0.8} roughness={0.4} />
          </mesh>
          <mesh position-y={-1.2}>
            <cylinderGeometry args={[0.015, 0.015, 1.6, 6]} />
            <meshStandardMaterial color="#a8a29e" />
          </mesh>
          <mesh position-y={-2.05} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.1, 0.03, 8, 20, Math.PI * 1.4]} />
            <meshStandardMaterial color="#d6d3d1" metalness={1} roughness={0.3} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/**
 * The demonstration robot (§6, Hall 05): a 3.4 m humanoid on a turntable,
 * with clickable zones — sensors, arm, hand, power core, legs.
 */
function BigRobot({ activeHotspot, onHotspot, reducedMotion, t, lang, dir }) {
  const turnRef = useRef(null)
  const headRef = useRef(null)
  const leftArmRef = useRef(null)
  const rightArmRef = useRef(null)
  const coreRef = useRef(null)
  const visorRef = useRef(null)
  const active = ROBOT_POINTS.find((p) => p.id === activeHotspot)
  useFaceVisitor(turnRef, active ? Math.atan2(active.position[0], active.position[2]) : null, { idleSpeed: 0.12, reducedMotion })

  useFrame(({ clock }) => {
    const time = reducedMotion ? 0 : clock.elapsedTime
    headRef.current.rotation.y = Math.sin(time * 0.6) * 0.35
    leftArmRef.current.rotation.x = Math.sin(time * 0.8) * 0.12
    rightArmRef.current.rotation.x = -Math.sin(time * 0.8) * 0.12 - 0.25
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.5)
    coreRef.current.material.color.set('#2ee6ff').multiplyScalar(1.8 + pulse * 1.4)
    visorRef.current.material.color.set('#2ee6ff').multiplyScalar(2 + pulse * 0.6)
  })

  const shell = useMemo(() => <meshStandardMaterial color="#e7e5e4" roughness={0.35} metalness={0.35} />, [])
  const dark = useMemo(() => <meshStandardMaterial color="#292524" roughness={0.45} metalness={0.8} />, [])
  const joint = useMemo(() => <meshStandardMaterial color="#f59e0b" roughness={0.4} metalness={0.6} emissive="#b45309" emissiveIntensity={0.5} />, [])

  const arm = (side) => (
    <>
      <mesh position-y={0}>
        <sphereGeometry args={[0.2, 24, 16]} />
        {joint}
      </mesh>
      <mesh position-y={-0.42}>
        <capsuleGeometry args={[0.13, 0.5, 6, 16]} />
        {shell}
      </mesh>
      <mesh position-y={-0.82}>
        <sphereGeometry args={[0.13, 20, 14]} />
        {dark}
      </mesh>
      <mesh position-y={-1.18}>
        <capsuleGeometry args={[0.11, 0.45, 6, 16]} />
        {shell}
      </mesh>
      {/* Hand: palm and three fingers */}
      <group position-y={-1.55}>
        <mesh>
          <boxGeometry args={[0.2, 0.16, 0.12]} />
          {dark}
        </mesh>
        {[-0.065, 0, 0.065].map((x) => (
          <mesh key={x} position={[x * side, -0.14, 0]}>
            <boxGeometry args={[0.045, 0.14, 0.05]} />
            {joint}
          </mesh>
        ))}
      </group>
    </>
  )

  return (
    <group ref={turnRef} position-y={0.3}>
      {/* Legs */}
      {[0.26, -0.26].map((x) => (
        <group key={x} position-x={x}>
          <mesh position-y={1.3}>
            <boxGeometry args={[0.3, 0.6, 0.32]} />
            {shell}
          </mesh>
          <mesh position-y={0.92}>
            <sphereGeometry args={[0.15, 20, 14]} />
            {joint}
          </mesh>
          <mesh position-y={0.5}>
            <boxGeometry args={[0.26, 0.7, 0.28]} />
            {shell}
          </mesh>
          <mesh position={[0, 0.08, 0.08]}>
            <boxGeometry args={[0.32, 0.16, 0.5]} />
            {dark}
          </mesh>
        </group>
      ))}
      {/* Pelvis and torso */}
      <mesh position-y={1.72}>
        <boxGeometry args={[0.7, 0.3, 0.4]} />
        {dark}
      </mesh>
      <mesh position-y={2.3}>
        <boxGeometry args={[1.05, 0.9, 0.6]} />
        {shell}
      </mesh>
      <mesh position={[0, 2.25, 0.31]}>
        <cylinderGeometry args={[0.17, 0.17, 0.04, 32]} />
        {dark}
      </mesh>
      <mesh ref={coreRef} position={[0, 2.25, 0.335]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.12, 0.12, 0.02, 32]} />
        <meshBasicMaterial color={neon('#2ee6ff', 2.5)} toneMapped={false} />
      </mesh>
      {/* Arms */}
      <group ref={leftArmRef} position={[0.66, 2.62, 0]}>
        {arm(1)}
      </group>
      <group ref={rightArmRef} position={[-0.66, 2.62, 0]}>
        {arm(-1)}
      </group>
      {/* Head */}
      <mesh position-y={2.83}>
        <cylinderGeometry args={[0.1, 0.12, 0.12, 16]} />
        {dark}
      </mesh>
      <group ref={headRef} position-y={3.08}>
        <mesh>
          <boxGeometry args={[0.5, 0.38, 0.44]} />
          {shell}
        </mesh>
        <mesh ref={visorRef} position-z={0.225}>
          <boxGeometry args={[0.4, 0.09, 0.02]} />
          <meshBasicMaterial color={neon('#2ee6ff', 2.4)} toneMapped={false} />
        </mesh>
        <mesh position={[0.16, 0.3, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.22, 6]} />
          {dark}
        </mesh>
        <mesh position={[0.16, 0.42, 0]}>
          <sphereGeometry args={[0.035, 12, 8]} />
          <meshBasicMaterial color={neon(AMBER, 3)} toneMapped={false} />
        </mesh>
      </group>

      {ROBOT_POINTS.map((point) => (
        <Hotspot
          key={point.id}
          id={point.id}
          position={point.position}
          active={activeHotspot === point.id}
          color={AMBER}
          size={0.11}
          hitRadius={0.3}
          onHotspot={onHotspot}
          reducedMotion={reducedMotion}
          title={t(`hotspots.robotics.${point.id}.title`)}
          lang={lang}
          dir={dir}
          onTop
        />
      ))}
    </group>
  )
}

/** Hall 05 room: an assembly hall — concrete, hazard stripes, crane, working arms, the robot in the centre. */
export function RoboticsHallRoom({ layout, reducedMotion, lowPower, activeHotspot, onHotspot, t, lang, dir }) {
  const floorRef = useRef(null)
  const floorUniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  useShaderTime(floorRef, reducedMotion)
  const R = layout.roomRadius
  const H = layout.wallHeight

  return (
    <group>
      <mesh ref={floorRef} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[R + 0.2, 96]} />
        <shaderMaterial vertexShader={floorVertex} fragmentShader={floorFragment} uniforms={floorUniforms} toneMapped={false} />
      </mesh>

      {/* Steel walls with ribs, amber light lines */}
      <mesh position-y={H / 2}>
        <cylinderGeometry args={[R, R, H, 96, 1, true]} />
        <meshStandardMaterial color="#26201b" roughness={0.6} metalness={0.6} emissive="#120c07" emissiveIntensity={0.6} side={BackSide} />
      </mesh>
      <WallStrips layout={layout} count={24} width={0.3} color="#3a3029" gap={0.2} />
      <WallStrips layout={layout} count={24} width={0.035} height={H * 0.6} y={H * 0.45} color={neon(AMBER, 1.3)} inset={0.2} gap={0.2} />
      <mesh position-y={H} rotation-x={Math.PI / 2}>
        <circleGeometry args={[R, 96]} />
        <meshStandardMaterial color="#14100c" roughness={0.8} side={BackSide} />
      </mesh>
      <mesh position-y={0.15} rotation-x={Math.PI / 2}>
        <torusGeometry args={[R - 0.08, 0.03, 6, 180]} />
        <meshBasicMaterial color={neon(AMBER, 1.8)} toneMapped={false} />
      </mesh>

      <Gantry layout={layout} reducedMotion={reducedMotion} />
      {ARMS.map((arm, i) => (
        <IndustrialArm key={i} arm={arm} reducedMotion={reducedMotion} offset={i * 2.1} />
      ))}

      {/* Turntable */}
      <mesh position-y={0.15}>
        <cylinderGeometry args={[1.55, 1.65, 0.3, 64]} />
        <meshStandardMaterial color="#1c1917" roughness={0.4} metalness={0.85} />
      </mesh>
      <mesh position-y={0.31} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[1.4, 1.5, 96]} />
        <meshBasicMaterial color={neon(AMBER, 2.2)} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 4.5, 2.5]} color="#fff1d6" intensity={25} distance={10} decay={1.5} />

      <BigRobot activeHotspot={activeHotspot} onHotspot={onHotspot} reducedMotion={reducedMotion} t={t} lang={lang} dir={dir} />

      <Sparkles count={lowPower ? 20 : 50} scale={[R * 1.5, 4, R * 1.5]} position={[0, 2.5, 0]} size={1.6} speed={reducedMotion ? 0 : 0.25} color={neon('#fcd34d', 1.6)} opacity={0.5} />
    </group>
  )
}
