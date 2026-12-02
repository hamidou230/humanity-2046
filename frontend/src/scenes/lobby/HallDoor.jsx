import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, MeshBasicMaterial } from 'three'
import { CanvasLabel } from '../core/CanvasLabel'
import { labelFont } from '../core/fonts'
import { neon } from '../core/neon'

const WIDTH = 2.8
const HEIGHT = 4.9 // total height, arch included
const RADIUS = WIDTH / 2
const SPRING = HEIGHT - RADIUS // height where the arch starts
const POST = 0.26
const GOLD = '#e9b949'

/*
 * Portal surface in the shape of the arch: a soft glow in the hall colour
 * with slow light ripples rising towards a luminous heart.
 */
const portalVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const portalFragment = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    vec2 p = vec2((vUv.x - 0.5) * ${WIDTH.toFixed(2)}, vUv.y * ${HEIGHT.toFixed(2)});
    // Arch mask: rectangle + half circle on top.
    vec2 c = vec2(0.0, ${SPRING.toFixed(2)});
    if (p.y > c.y && length(p - c) > ${RADIUS.toFixed(2)}) discard;

    vec2 heart = vec2(0.0, ${(HEIGHT * 0.45).toFixed(2)});
    float d = length((p - heart) * vec2(1.0, 0.75));
    float glow = exp(-d * 1.3);
    float ripples = 0.5 + 0.5 * sin(d * 7.0 - uTime * 1.4);
    float edge = smoothstep(${(RADIUS - 0.25).toFixed(2)}, ${RADIUS.toFixed(2)}, max(abs(p.x), p.y > c.y ? length(p - c) : 0.0));

    vec3 color = uColor * 0.08
      + uColor * glow * (0.55 + ripples * 0.35)
      + mix(uColor, vec3(1.0), 0.5) * pow(glow, 3.0) * 0.8
      + uColor * edge * 0.6;
    gl_FragColor = vec4(color * uIntensity, 1.0);
  }
`

/**
 * One hall entrance: arch with a polished gold frame, an inner light line in
 * the hall colour and a glowing portal. Lights up when focused (EF-03).
 */
export function HallDoor({ door, name, lang, dir, focused, visited, reducedMotion, mobile, onHover, onSelect }) {
  // Phones: bigger labels, readable from across the room on a small screen.
  const labelScale = mobile ? 1.6 : 1
  const { hall } = door
  const portal = useRef(null)
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uIntensity: { value: 1 }, uColor: { value: new Color(hall.accent) } }),
    [hall.accent],
  )
  // One shared material for the inner light line, so its brightness can be animated.
  const lineMaterial = useMemo(() => new MeshBasicMaterial({ color: neon(hall.accent, 1.8), toneMapped: false }), [hall.accent])
  useEffect(() => () => lineMaterial.dispose(), [lineMaterial])

  useFrame((_, delta) => {
    // R3F copies each uniform into the material: always update the material's own uniforms.
    const u = portal.current.material.uniforms
    if (!reducedMotion) u.uTime.value += delta
    const target = focused ? 1.6 : 1
    u.uIntensity.value += (target - u.uIntensity.value) * Math.min(1, delta * 5)
    lineMaterial.color.set(hall.accent).multiplyScalar(1.8 + (u.uIntensity.value - 1) * 4)
  })

  // R3F gives `delta` = pixels moved between press and release: ignore drags (looking around).
  const handleClick = (event) => {
    if (event.delta > 6) return
    event.stopPropagation()
    onSelect(hall.id)
  }

  const goldMaterial = <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.35} roughness={0.25} metalness={1} />

  return (
    <group position={[door.x, 0, door.z]} rotation-y={door.rotationY}>
      <group
        onPointerOver={(event) => {
          event.stopPropagation()
          onHover(hall.id)
        }}
        onPointerOut={() => onHover(null)}
        onClick={handleClick}
      >
        {/* Gold frame: two posts + arch */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * (RADIUS + POST / 2), SPRING / 2, 0]}>
            <boxGeometry args={[POST, SPRING, POST * 1.4]} />
            {goldMaterial}
          </mesh>
        ))}
        <mesh position={[0, SPRING, 0]}>
          <torusGeometry args={[RADIUS + POST / 2, POST / 2, 12, 48, Math.PI]} />
          {goldMaterial}
        </mesh>
        {/* Plinths */}
        {[-1, 1].map((side) => (
          <mesh key={`b${side}`} position={[side * (RADIUS + POST / 2), 0.15, 0]}>
            <boxGeometry args={[POST * 1.6, 0.3, POST * 1.9]} />
            <meshStandardMaterial color="#121e45" roughness={0.4} metalness={0.8} />
          </mesh>
        ))}

        {/* Inner light line in the hall colour */}
        {[-1, 1].map((side) => (
          <mesh key={`l${side}`} material={lineMaterial} position={[side * (RADIUS - 0.03), SPRING / 2, 0.12]}>
            <boxGeometry args={[0.035, SPRING, 0.02]} />
          </mesh>
        ))}
        <mesh material={lineMaterial} position={[0, SPRING, 0.12]}>
          <torusGeometry args={[RADIUS - 0.03, 0.018, 6, 48, Math.PI]} />
        </mesh>

        {/* Portal */}
        <mesh ref={portal} position={[0, HEIGHT / 2, -0.02]}>
          <planeGeometry args={[WIDTH, HEIGHT]} />
          <shaderMaterial vertexShader={portalVertex} fragmentShader={portalFragment} uniforms={uniforms} toneMapped={false} />
        </mesh>
      </group>

      {/* Labels on the wall above the arch */}
      <group position={[0, HEIGHT + 0.35, 0.25]} scale={labelScale}>
        <CanvasLabel text={`HALL ${hall.number}`} font={labelFont('tech')} color={GOLD} height={0.26} glow={12} position={[0, 0.2, 0]} />
        <CanvasLabel text={name} font={labelFont('display', lang)} dir={dir} height={0.48} position={[0, 0.75, 0]} />
      </group>
      {visited && (
        <mesh position={[0, HEIGHT + 0.35 + 1.35 * labelScale, 0.25]}>
          <circleGeometry args={[0.07, 24]} />
          <meshBasicMaterial color={neon(hall.accent, 3)} toneMapped={false} />
        </mesh>
      )}

      {/* Light spill on the floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 1.6]}>
        <planeGeometry args={[WIDTH + 0.4, 3.2]} />
        <meshBasicMaterial color={hall.accent} transparent opacity={focused ? 0.16 : 0.05} depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 2.4, 1.4]} color={hall.accent} intensity={focused ? 9 : 3.5} distance={7} decay={1.8} />
    </group>
  )
}
