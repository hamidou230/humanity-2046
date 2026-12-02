import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, MeshBasicMaterial } from 'three'
import { CanvasLabel } from '../core/CanvasLabel'
import { labelFont } from '../core/fonts'
import { neon } from '../core/neon'

const WIDTH = 2.8
const HEIGHT = 4.4
const POST = 0.34
const DEPTH = 0.5

/*
 * Portal surface: an energy tunnel — rectangular rings flowing towards a
 * bright vanishing point, with glowing edges. Tinted with the hall colour.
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
    vec2 p = vUv - 0.5;
    p.x *= ${(WIDTH / HEIGHT).toFixed(3)};
    // Rectangular distance from the centre: 0 at the vanishing point.
    float d = max(abs(p.x) * 1.55, abs(p.y));
    float depth = 1.0 / (d + 0.06);
    float rings = smoothstep(0.86, 1.0, fract(depth * 0.35 - uTime * 0.55));
    float core = smoothstep(0.22, 0.0, d);
    float edge = smoothstep(0.42, 0.5, d);
    float sparkle = 0.5 + 0.5 * sin(vUv.y * 90.0 - uTime * 4.0);

    vec3 base = uColor * 0.10;
    vec3 color = base
      + uColor * rings * (0.35 + d) * 1.4
      + uColor * edge * 1.6
      + mix(uColor, vec3(1.0), 0.6) * core * 1.8
      + uColor * sparkle * 0.04;
    gl_FragColor = vec4(color * uIntensity, 1.0);
  }
`

/**
 * One hall entrance in the lobby wall: dark metal frame with neon strips in
 * the hall colour, energy tunnel, number + name. Lights up when focused (EF-03).
 */
export function HallDoor({ door, name, lang, dir, focused, visited, reducedMotion, onHover, onSelect }) {
  const { hall } = door
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uIntensity: { value: 1 }, uColor: { value: new Color(hall.accent) } }),
    [hall.accent],
  )
  // One shared material for all neon strips, so its brightness can be animated.
  const stripMaterial = useMemo(() => new MeshBasicMaterial({ color: neon(hall.accent, 2.2), toneMapped: false }), [hall.accent])
  useEffect(() => () => stripMaterial.dispose(), [stripMaterial])

  useFrame((_, delta) => {
    if (!reducedMotion) uniforms.uTime.value += delta
    const target = focused ? 1.7 : 1
    uniforms.uIntensity.value += (target - uniforms.uIntensity.value) * Math.min(1, delta * 5)
    // Neon strips brighten with the focus (2.2 → 4.5).
    stripMaterial.color.set(hall.accent).multiplyScalar(2.2 + (uniforms.uIntensity.value - 1) * 3.3)
  })

  // R3F gives `delta` = pixels moved between press and release: ignore drags (looking around).
  const handleClick = (event) => {
    if (event.delta > 6) return
    event.stopPropagation()
    onSelect(hall.id)
  }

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
        {/* Metal frame */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * (WIDTH / 2 + POST / 2), HEIGHT / 2, 0]}>
            <boxGeometry args={[POST, HEIGHT + 0.02, DEPTH]} />
            <meshStandardMaterial color="#0d1633" roughness={0.3} metalness={0.9} />
          </mesh>
        ))}
        <mesh position={[0, HEIGHT + POST / 2, 0]}>
          <boxGeometry args={[WIDTH + POST * 2, POST, DEPTH]} />
          <meshStandardMaterial color="#0d1633" roughness={0.3} metalness={0.9} />
        </mesh>

        {/* Neon strips on the inner edge of the frame */}
        {[-1, 1].map((side) => (
          <mesh key={`s${side}`} material={stripMaterial} position={[side * (WIDTH / 2 + 0.02), HEIGHT / 2, DEPTH / 2 + 0.01]}>
            <boxGeometry args={[0.05, HEIGHT, 0.02]} />
          </mesh>
        ))}
        <mesh material={stripMaterial} position={[0, HEIGHT + 0.02, DEPTH / 2 + 0.01]}>
          <boxGeometry args={[WIDTH + 0.09, 0.05, 0.02]} />
        </mesh>
        {/* Threshold */}
        <mesh material={stripMaterial} position={[0, 0.02, DEPTH / 2 + 0.2]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[WIDTH + POST * 2, 0.06]} />
        </mesh>

        {/* Energy tunnel */}
        <mesh position={[0, HEIGHT / 2, -0.05]}>
          <planeGeometry args={[WIDTH, HEIGHT]} />
          <shaderMaterial vertexShader={portalVertex} fragmentShader={portalFragment} uniforms={uniforms} toneMapped={false} />
        </mesh>
      </group>

      {/* Labels above the door */}
      <CanvasLabel text={`HALL ${hall.number}`} font={labelFont('tech')} color={hall.accent} height={0.32} glow={20} position={[0, HEIGHT + 0.75, 0.3]} />
      <CanvasLabel text={name} font={labelFont('display', lang)} dir={dir} height={0.58} position={[0, HEIGHT + 1.45, 0.3]} />
      {visited && (
        <mesh position={[0, HEIGHT + 2.2, 0.3]}>
          <circleGeometry args={[0.09, 24]} />
          <meshBasicMaterial color={neon('#e9b949', 3)} toneMapped={false} />
        </mesh>
      )}

      {/* Light spill on the floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 1.6]}>
        <planeGeometry args={[WIDTH + 0.4, 3.2]} />
        <meshBasicMaterial color={hall.accent} transparent opacity={focused ? 0.2 : 0.07} depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 2.2, 1.2]} color={hall.accent} intensity={focused ? 10 : 4} distance={7} decay={1.8} />
    </group>
  )
}
