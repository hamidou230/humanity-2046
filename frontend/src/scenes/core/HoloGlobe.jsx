import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, BackSide, Color } from 'three'
import { neon } from './neon'
import { useLandPoints } from './useLandPoints'

export const GLOBE_RADIUS = 2

/* Continents as glowing dots that twinkle and pulse with a scan line. */
const dotsVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vGlow;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float twinkle = 0.65 + 0.35 * sin(uTime * 2.0 + aSeed * 40.0);
    float scan = smoothstep(0.12, 0.0, abs(position.y - (mod(uTime * 0.9, 5.0) - 2.5)));
    vGlow = twinkle + scan * 1.8;
    // gl_PointSize is in device pixels: scale by the pixel ratio (Retina screens).
    gl_PointSize = uSize * uPixelRatio * (1.0 + scan * 0.6) / -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
  }
`
const dotsFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vGlow;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = smoothstep(0.5, 0.1, d);
    gl_FragColor = vec4(uColor * vGlow, alpha);
  }
`

/* Fresnel atmosphere halo around the globe. */
const atmosphereVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`
const atmosphereFragment = /* glsl */ `
  uniform vec3 uColor;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float rim = pow(max(1.0 - abs(dot(vNormal, vView)), 0.0), 3.0);
    gl_FragColor = vec4(uColor * rim * 1.6, rim);
  }
`

function OrbitRing({ radius, tilt, color, speed, satelliteSize, reducedMotion }) {
  const group = useRef(null)
  useFrame((_, delta) => {
    if (!reducedMotion) group.current.rotation.y += delta * speed
  })
  return (
    <group rotation={tilt}>
      <group ref={group}>
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[radius, 0.008, 6, 160]} />
          <meshBasicMaterial color={neon(color, 1.4)} transparent opacity={0.55} toneMapped={false} />
        </mesh>
        <mesh position={[radius, 0, 0]}>
          <sphereGeometry args={[satelliteSize, 16, 16]} />
          <meshBasicMaterial color={neon(color, 4)} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

/**
 * Holographic globe (radius 2, centred on its group): dotted continents,
 * atmosphere glow and optional orbiting satellites. Used by the lobby and the
 * Time Portal.
 */
export function HoloGlobe({ reducedMotion, lowPower, orbits = true }) {
  const globe = useRef(null)
  const dots = useRef(null)
  const land = useLandPoints(lowPower ? 14000 : 26000, GLOBE_RADIUS)
  const pixelRatio = useThree((state) => state.viewport.dpr)

  const dotUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: lowPower ? 40 : 34 },
      uPixelRatio: { value: 1 },
      uColor: { value: neon('#2ee6ff', 1.8) },
    }),
    [lowPower],
  )
  dotUniforms.uPixelRatio.value = pixelRatio // initial value; kept in sync below
  const atmosphereUniforms = useMemo(() => ({ uColor: { value: new Color('#4fd8ff') } }), [])

  useFrame((_, delta) => {
    // R3F copies each uniform into the material: always update the material's own uniforms.
    const u = dots.current?.material.uniforms
    if (u) u.uPixelRatio.value = pixelRatio
    if (reducedMotion) return
    if (u) u.uTime.value += delta
    globe.current.rotation.y += delta * 0.08
  })

  return (
    <group>
    <group ref={globe} rotation-z={0.41 /* Earth's axial tilt */}>
      {/* Opaque dark core: hides the back of the globe and whatever is behind it */}
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS * 0.985, 64, 48]} />
        <meshBasicMaterial color="#04142a" />
      </mesh>
      {land && land.positions.length > 0 && (
        <points ref={dots}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[land.positions, 3]} />
            <bufferAttribute attach="attributes-aSeed" args={[land.seeds, 1]} />
          </bufferGeometry>
          <shaderMaterial
            vertexShader={dotsVertex}
            fragmentShader={dotsFragment}
            uniforms={dotUniforms}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
            toneMapped={false}
          />
        </points>
      )}
      {/* Latitude rings */}
      {[-0.5, 0, 0.5].map((lat) => (
        <mesh key={lat} position-y={Math.sin(lat) * GLOBE_RADIUS * 1.01} rotation-x={Math.PI / 2}>
          <torusGeometry args={[Math.cos(lat) * GLOBE_RADIUS * 1.01, 0.004, 4, 128]} />
          <meshBasicMaterial color={neon('#2ee6ff', 1.2)} transparent opacity={lat === 0 ? 0.6 : 0.25} toneMapped={false} />
        </mesh>
      ))}
    </group>

    <mesh scale={1.14}>
      <sphereGeometry args={[GLOBE_RADIUS, 64, 48]} />
      <shaderMaterial
        vertexShader={atmosphereVertex}
        fragmentShader={atmosphereFragment}
        uniforms={atmosphereUniforms}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        side={BackSide}
        toneMapped={false}
      />
    </mesh>

    {orbits && (
      <>
        <OrbitRing radius={2.75} tilt={[0.35, 0, 0.2]} color="#2ee6ff" speed={0.35} satelliteSize={0.05} reducedMotion={reducedMotion} />
        <OrbitRing radius={3.2} tilt={[-0.5, 0.4, -0.3]} color="#e9b949" speed={-0.22} satelliteSize={0.06} reducedMotion={reducedMotion} />
      </>
    )}
    </group>
  )
}
