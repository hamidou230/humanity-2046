import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color } from 'three'
import { CanvasLabel } from '../core/CanvasLabel'
import { labelFont } from '../core/fonts'

const WIDTH = 2.8
const HEIGHT = 4.4
const POST = 0.22

/* Swirling portal surface, tinted with the hall's accent colour. */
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
    p.x *= 0.64;
    float r = length(p);
    float a = atan(p.y, p.x);
    float swirl = 0.5 + 0.5 * sin(a * 3.0 + r * 18.0 - uTime * 1.8);
    float core = smoothstep(0.55, 0.0, r);
    float scan = 0.5 + 0.5 * sin(vUv.y * 60.0 + uTime * 3.0);
    vec3 color = uColor * (0.25 + swirl * 0.55 * core + scan * 0.08) * uIntensity;
    color += vec3(1.0) * pow(core, 4.0) * 0.25 * uIntensity;
    gl_FragColor = vec4(color, 0.92);
  }
`

/**
 * One hall entrance in the lobby wall: glowing frame in the hall's colour,
 * animated portal, number + name. Lights up when hovered or focused (EF-03).
 */
export function HallDoor({ door, name, lang, dir, focused, visited, reducedMotion, onHover, onSelect }) {
  const { hall } = door
  const frameMaterial = useRef(null)
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uIntensity: { value: 1 }, uColor: { value: new Color(hall.accent) } }),
    [hall.accent],
  )

  useFrame((_, delta) => {
    if (!reducedMotion) uniforms.uTime.value += delta
    const target = focused ? 1.9 : 1
    uniforms.uIntensity.value += (target - uniforms.uIntensity.value) * Math.min(1, delta * 6)
    if (frameMaterial.current) frameMaterial.current.emissiveIntensity = uniforms.uIntensity.value * 1.4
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
        {/* Frame */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * (WIDTH / 2 + POST / 2), HEIGHT / 2, 0]}>
            <boxGeometry args={[POST, HEIGHT, POST]} />
            <meshStandardMaterial ref={side === -1 ? frameMaterial : undefined} color="#0b1430" emissive={hall.accent} emissiveIntensity={1.4} />
          </mesh>
        ))}
        <mesh position={[0, HEIGHT + POST / 2, 0]}>
          <boxGeometry args={[WIDTH + POST * 2, POST, POST]} />
          <meshStandardMaterial color="#0b1430" emissive={hall.accent} emissiveIntensity={1.4} />
        </mesh>

        {/* Portal surface */}
        <mesh position={[0, HEIGHT / 2, -0.02]}>
          <planeGeometry args={[WIDTH, HEIGHT]} />
          <shaderMaterial vertexShader={portalVertex} fragmentShader={portalFragment} uniforms={uniforms} transparent toneMapped={false} />
        </mesh>
      </group>

      {/* Labels above the door */}
      <CanvasLabel
        text={`HALL ${hall.number}`}
        font={labelFont('tech')}
        color={hall.accent}
        height={0.34}
        glow={18}
        position={[0, HEIGHT + 0.7, 0.05]}
      />
      <CanvasLabel
        text={name}
        font={labelFont('display', lang)}
        dir={dir}
        height={0.6}
        position={[0, HEIGHT + 1.45, 0.05]}
      />
      {visited && (
        <mesh position={[0, HEIGHT + 2.3, 0.05]}>
          <circleGeometry args={[0.1, 24]} />
          <meshBasicMaterial color="#e9b949" toneMapped={false} />
        </mesh>
      )}

      {/* Light spill on the floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 1.4]}>
        <planeGeometry args={[WIDTH + 0.6, 2.8]} />
        <meshBasicMaterial color={hall.accent} transparent opacity={focused ? 0.22 : 0.09} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}
