import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, DoubleSide } from 'three'
import { PEDESTAL_RADIUS } from './layout'

/*
 * Holographic Earth (EF-02): a light shader — latitude/longitude grid,
 * fresnel rim glow and moving scan lines. No texture to download.
 */
const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vHeight;
  void main() {
    vUv = uv;
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-viewPosition.xyz);
    vHeight = position.y;
    gl_Position = projectionMatrix * viewPosition;
  }
`

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uRim;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vHeight;

  float gridLine(float coord, float count, float width) {
    float f = abs(fract(coord * count) - 0.5);
    return smoothstep(width, 0.0, 0.5 - f);
  }

  void main() {
    float meridians = gridLine(vUv.x, 24.0, 0.04);
    float parallels = gridLine(vUv.y, 12.0, 0.04);
    float grid = max(meridians, parallels);
    float fresnel = pow(1.0 - abs(dot(vNormalView, vViewDir)), 2.2);
    float scan = smoothstep(0.92, 1.0, sin(vHeight * 9.0 - uTime * 1.6)) * 0.6;

    vec3 color = uColor * (grid * 0.9 + scan) + uRim * fresnel * 1.3;
    float alpha = clamp(grid * 0.55 + fresnel * 0.9 + scan * 0.4 + 0.04, 0.0, 1.0);
    gl_FragColor = vec4(color, alpha);
  }
`

export function HoloEarth({ reducedMotion }) {
  const globe = useRef(null)
  const ringA = useRef(null)
  const ringB = useRef(null)

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new Color('#2ee6ff') },
      uRim: { value: new Color('#8b5cf6') },
    }),
    [],
  )

  useFrame((_, delta) => {
    if (reducedMotion) return
    uniforms.uTime.value += delta
    globe.current.rotation.y += delta * 0.12
    ringA.current.rotation.z += delta * 0.25
    ringB.current.rotation.z -= delta * 0.18
  })

  return (
    <group>
      {/* Pedestal */}
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[PEDESTAL_RADIUS, PEDESTAL_RADIUS + 0.2, 0.6, 64]} />
        <meshStandardMaterial color="#0b1430" roughness={0.4} metalness={0.8} />
      </mesh>
      <mesh position={[0, 0.61, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[PEDESTAL_RADIUS - 0.25, PEDESTAL_RADIUS - 0.12, 96]} />
        <meshBasicMaterial color="#2ee6ff" toneMapped={false} />
      </mesh>

      {/* Projection beam */}
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[2.1, PEDESTAL_RADIUS - 0.3, 2, 48, 1, true]} />
        <meshBasicMaterial color="#2ee6ff" transparent opacity={0.06} side={DoubleSide} depthWrite={false} blending={AdditiveBlending} />
      </mesh>

      <group position={[0, 3.6, 0]}>
        <mesh ref={globe} rotation-z={0.41 /* Earth's axial tilt */}>
          <sphereGeometry args={[2, 64, 48]} />
          <shaderMaterial
            vertexShader={vertexShader}
            fragmentShader={fragmentShader}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
            side={DoubleSide}
          />
        </mesh>
        <mesh ref={ringA} rotation-x={Math.PI / 2.3}>
          <torusGeometry args={[2.7, 0.015, 8, 128]} />
          <meshBasicMaterial color="#2ee6ff" transparent opacity={0.7} toneMapped={false} />
        </mesh>
        <mesh ref={ringB} rotation-x={Math.PI / 1.8} rotation-y={0.5}>
          <torusGeometry args={[3.1, 0.01, 8, 128]} />
          <meshBasicMaterial color="#e9b949" transparent opacity={0.55} toneMapped={false} />
        </mesh>
        <pointLight color="#2ee6ff" intensity={18} distance={14} decay={1.6} />
      </group>
    </group>
  )
}
