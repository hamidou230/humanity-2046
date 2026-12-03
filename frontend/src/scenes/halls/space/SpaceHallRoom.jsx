import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles, Stars } from '@react-three/drei'
import { AdditiveBlending, BackSide, CanvasTexture, DoubleSide, SRGBColorSpace } from 'three'
import { NebulaSky } from '../../core/NebulaSky'
import { neon } from '../../core/neon'
import { Hotspot } from '../Hotspot'
import { WallStrips } from '../WallStrips'
import { useShaderTime } from '../shared'
import { LAYOUT, ORRERY_Y, PLANETS, SUN_RADIUS } from './layout'

const CYAN = '#2ee6ff'
const PARAPET = 1.1

/* Deck floor: dark metal plates with concentric guide rings and radial lines. */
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
  void main() {
    float r = length(vPos);
    float a = atan(vPos.y, vPos.x);
    // Distance to the nearest line, in cell units (0 on the line).
    float rings = smoothstep(0.03, 0.0, 0.5 - abs(fract(r / 1.3) - 0.5));
    float spokes = smoothstep(0.015, 0.0, 0.5 - abs(fract(a / 6.2831853 * 24.0) - 0.5)) * step(4.3, r);
    float plates = step(0.985, fract(vPos.x / 2.0)) + step(0.985, fract(vPos.y / 2.0));
    float wave = pow(0.5 + 0.5 * sin(r * 1.6 - uTime * 1.4), 12.0);
    vec3 base = vec3(0.025, 0.035, 0.07) + vec3(0.02) * min(plates, 1.0);
    vec3 line = vec3(0.18, 0.9, 1.0);
    vec3 color = base + line * (rings * (0.25 + wave * 1.2) + spokes * 0.18);
    // Holographic disc under the orrery.
    color += vec3(0.1, 0.45, 0.6) * smoothstep(4.3, 0.5, r) * 0.25;
    color *= smoothstep(${(LAYOUT.roomRadius + 0.2).toFixed(1)}, ${(LAYOUT.roomRadius - 2).toFixed(1)}, r) * 0.6 + 0.4;
    gl_FragColor = vec4(color, 1.0);
  }
`

/* Sun corona: fresnel glow. */
const coronaVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`
const coronaFragment = /* glsl */ `
  float sq(float x) { return x * x; }
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float rim = sq(1.0 - abs(dot(vNormal, vView)));
    float flicker = 0.85 + 0.15 * sin(uTime * 3.0 + vNormal.y * 12.0);
    gl_FragColor = vec4(vec3(2.4, 1.1, 0.3) * rim * flicker, rim);
  }
`

/** Horizontal colour bands (gas giants), drawn on a small canvas. */
function useBandTexture(bands) {
  const texture = useMemo(() => {
    if (!bands) return null
    const canvas = document.createElement('canvas')
    canvas.width = 4
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    for (let y = 0; y < 64; y += 1) {
      const t = y / 64
      ctx.fillStyle = bands[Math.floor((Math.sin(t * 19) * 0.5 + 0.5) * bands.length) % bands.length]
      ctx.fillRect(0, y, 4, 1)
    }
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    return map
  }, [bands])
  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function Planet({ planet, angleRef, active, onHotspot, reducedMotion, title, lang, dir }) {
  const orbitRef = useRef(null)
  const spinRef = useRef(null)
  const map = useBandTexture(planet.bands)
  useFrame((_, delta) => {
    orbitRef.current.rotation.y = angleRef.current * planet.speed + planet.start
    if (!reducedMotion) spinRef.current.rotation.y += delta * 0.6
  })
  return (
    <>
      {/* Orbit line */}
      <mesh rotation-x={-Math.PI / 2}>
        <ringGeometry args={[planet.orbit - 0.006, planet.orbit + 0.006, 160]} />
        <meshBasicMaterial color={neon(CYAN, active ? 2.4 : 1)} transparent opacity={active ? 0.9 : 0.28} depthWrite={false} blending={AdditiveBlending} toneMapped={false} side={DoubleSide} />
      </mesh>
      <group ref={orbitRef}>
        <group position={[planet.orbit, 0, 0]}>
          <group rotation-z={planet.tilt ?? 0.25}>
            <mesh ref={spinRef}>
              <sphereGeometry args={[planet.radius, 32, 24]} />
              <meshStandardMaterial color={map ? '#ffffff' : planet.color} map={map} emissive={planet.emissive ?? planet.color} emissiveIntensity={0.12} roughness={0.8} />
            </mesh>
            {planet.ring && (
              <mesh rotation-x={Math.PI / 2}>
                <ringGeometry args={[planet.radius * 1.35, planet.radius * 2.2, 64]} />
                <meshStandardMaterial color="#d9c48f" transparent opacity={0.75} side={DoubleSide} roughness={0.9} />
              </mesh>
            )}
          </group>
          <Hotspot
            id={planet.id}
            position={[0, 0, 0]}
            active={active}
            color={CYAN}
            size={planet.radius * 1.3 + 0.05}
            hitRadius={Math.max(0.3, planet.radius * 1.7)}
            onHotspot={onHotspot}
            reducedMotion={reducedMotion}
            title={title}
            lang={lang}
            dir={dir}
          />
        </group>
      </group>
    </>
  )
}

/**
 * The interactive solar system (§6, Hall 02): the Sun and eight planets
 * on their orbits, each one selectable. Orbits pause while one is selected.
 */
function Orrery({ activeHotspot, onHotspot, reducedMotion, t, lang, dir }) {
  const angleRef = useRef(0)
  const corona = useRef(null)
  const sun = useRef(null)
  const coronaUniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  useShaderTime(corona, reducedMotion)
  useFrame((_, delta) => {
    if (reducedMotion || activeHotspot) return
    angleRef.current += delta * 0.15
    sun.current.rotation.y += delta * 0.1
  })

  return (
    <group>
      {/* Base and central column */}
      <mesh position-y={0.12}>
        <cylinderGeometry args={[0.9, 1.05, 0.24, 64]} />
        <meshStandardMaterial color="#0c1424" roughness={0.3} metalness={0.9} />
      </mesh>
      <mesh position-y={0.25} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.78, 0.86, 96]} />
        <meshBasicMaterial color={neon(CYAN, 3)} toneMapped={false} />
      </mesh>
      <mesh position-y={(ORRERY_Y - SUN_RADIUS) / 2 + 0.12}>
        <cylinderGeometry args={[0.04, 0.08, ORRERY_Y - SUN_RADIUS - 0.1, 12]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={1} />
      </mesh>

      <group position-y={ORRERY_Y}>
        <mesh ref={sun}>
          <sphereGeometry args={[SUN_RADIUS, 48, 32]} />
          <meshBasicMaterial color={neon('#ffb347', 2.2)} toneMapped={false} />
        </mesh>
        <mesh ref={corona} scale={1.35}>
          <sphereGeometry args={[SUN_RADIUS, 48, 32]} />
          <shaderMaterial vertexShader={coronaVertex} fragmentShader={coronaFragment} uniforms={coronaUniforms} transparent depthWrite={false} blending={AdditiveBlending} side={BackSide} toneMapped={false} />
        </mesh>
        <pointLight color="#ffd8a0" intensity={30} distance={14} decay={1.4} />
        <Hotspot
          id="sun"
          position={[0, 0, 0]}
          active={activeHotspot === 'sun'}
          color="#ffd166"
          size={SUN_RADIUS * 1.45}
          hitRadius={SUN_RADIUS * 1.2}
          onHotspot={onHotspot}
          reducedMotion={reducedMotion}
          title={t('hotspots.space.sun.title')}
          lang={lang}
          dir={dir}
        />
        {PLANETS.map((planet) => (
          <Planet
            key={planet.id}
            planet={planet}
            angleRef={angleRef}
            active={activeHotspot === planet.id}
            onHotspot={onHotspot}
            reducedMotion={reducedMotion}
            title={t(`hotspots.space.${planet.id}.title`)}
            lang={lang}
            dir={dir}
          />
        ))}
      </group>
    </group>
  )
}

/** Hall 02 room: an observation deck open on a nebula, with the solar system in the centre. */
export function SpaceHallRoom({ layout, reducedMotion, lowPower, activeHotspot, onHotspot, t, lang, dir }) {
  const floor = useRef(null)
  const floorUniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  useShaderTime(floor, reducedMotion)
  const R = layout.roomRadius

  return (
    <group>
      <NebulaSky reducedMotion={reducedMotion} radius={90} />
      <Stars radius={60} depth={25} count={lowPower ? 1500 : 4000} factor={3} fade speed={reducedMotion ? 0 : 0.3} />

      <mesh ref={floor} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[R + 0.3, 96]} />
        <shaderMaterial vertexShader={floorVertex} fragmentShader={floorFragment} uniforms={floorUniforms} toneMapped={false} />
      </mesh>

      {/* Parapet, with a glowing handrail */}
      <mesh position-y={PARAPET / 2}>
        <cylinderGeometry args={[R, R, PARAPET, 96, 1, true]} />
        <meshStandardMaterial color="#111a2c" roughness={0.4} metalness={0.8} side={BackSide} />
      </mesh>
      <mesh position-y={PARAPET} rotation-x={Math.PI / 2}>
        <torusGeometry args={[R - 0.08, 0.05, 8, 180]} />
        <meshBasicMaterial color={neon(CYAN, 2.2)} toneMapped={false} />
      </mesh>
      <mesh position-y={0.12} rotation-x={Math.PI / 2}>
        <torusGeometry args={[R - 0.1, 0.02, 6, 180]} />
        <meshBasicMaterial color={neon(CYAN, 1.5)} toneMapped={false} />
      </mesh>

      {/* Window frame: mullions up to a ring; the rest is open sky */}
      <WallStrips layout={layout} count={28} width={0.12} height={layout.wallHeight + 1.5 - PARAPET} y={PARAPET + (layout.wallHeight + 1.5 - PARAPET) / 2} color="#1b2740" gap={0.2} />
      <WallStrips layout={layout} count={28} width={0.02} height={layout.wallHeight + 1.5 - PARAPET} y={PARAPET + (layout.wallHeight + 1.5 - PARAPET) / 2} color={neon(CYAN, 1.2)} inset={0.13} gap={0.2} />
      <mesh position-y={layout.wallHeight + 1.5} rotation-x={Math.PI / 2}>
        <torusGeometry args={[R - 0.05, 0.09, 8, 180]} />
        <meshStandardMaterial color="#1b2740" roughness={0.4} metalness={0.8} />
      </mesh>

      <Orrery activeHotspot={activeHotspot} onHotspot={onHotspot} reducedMotion={reducedMotion} t={t} lang={lang} dir={dir} />

      <Sparkles count={lowPower ? 25 : 60} scale={[R * 1.6, 5, R * 1.6]} position={[0, 3, 0]} size={1.6} speed={reducedMotion ? 0 : 0.15} color={neon('#a5f3fc', 1.6)} opacity={0.5} />
    </group>
  )
}
