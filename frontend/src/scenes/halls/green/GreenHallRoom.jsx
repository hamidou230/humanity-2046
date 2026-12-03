import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { AdditiveBlending, BackSide, Color, Object3D } from 'three'
import { neon } from '../../core/neon'
import { useLandPoints } from '../../core/useLandPoints'
import { Hotspot } from '../Hotspot'
import { latLon, seeded, useFaceVisitor, wrap } from '../shared'
import { GLOBE_RADIUS, GLOBE_Y, SOLUTIONS } from './layout'

const GREEN = '#34d399'

/* Sky seen through the glass dome: teal dusk, hazy brown when polluted. */
const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const skyFragment = /* glsl */ `
  uniform float uMix;
  varying vec3 vDir;
  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    vec3 cleanTop = vec3(0.02, 0.12, 0.16);
    vec3 cleanHorizon = vec3(0.16, 0.42, 0.36);
    vec3 smogTop = vec3(0.05, 0.045, 0.04);
    vec3 smogHorizon = vec3(0.24, 0.17, 0.1);
    vec3 top = mix(smogTop, cleanTop, uMix);
    vec3 horizon = mix(smogHorizon, cleanHorizon, uMix);
    gl_FragColor = vec4(mix(horizon, top, pow(h, 0.6)), 1.0);
  }
`

/* Garden floor: moss and grass patches, a pale stone path around the planet. */
const floorVertex = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const floorFragment = /* glsl */ `
  uniform float uMix;
  uniform float uPath;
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
    float n = noise(vPos * 0.8) * 0.6 + noise(vPos * 3.0) * 0.4;
    vec3 moss = mix(vec3(0.03, 0.12, 0.05), vec3(0.08, 0.24, 0.08), n);
    vec3 dry = mix(vec3(0.14, 0.11, 0.07), vec3(0.22, 0.18, 0.1), n);
    vec3 color = mix(dry, moss, uMix);
    // Stone path: a ring through the exhibits, and the entrance alley.
    float ring = smoothstep(0.95, 0.75, abs(r - uPath));
    float alley = smoothstep(0.8, 0.6, abs(vPos.x)) * step(0.0, -vPos.y) * step(uPath, -vPos.y);
    float stones = smoothstep(0.08, 0.15, abs(fract(vPos.x * 1.2 + noise(vPos * 2.0)) - 0.5)) * smoothstep(0.08, 0.15, abs(fract(vPos.y * 1.2) - 0.5));
    vec3 stone = vec3(0.32, 0.33, 0.3) * (0.75 + 0.25 * stones);
    color = mix(color, stone, max(ring, alley));
    // Planter around the planet.
    color = mix(color, vec3(0.05, 0.16, 0.07), smoothstep(2.4, 2.2, r));
    // Little glowing flowers in the moss (sustainable only).
    vec2 cell = vPos * 5.0;
    vec2 jitter = vec2(hash(floor(cell) + 3.1), hash(floor(cell) + 7.7)) * 0.5 - 0.25;
    float petal = smoothstep(0.07, 0.03, length(fract(cell) - 0.5 - jitter));
    float flower = petal * step(0.93, hash(floor(cell))) * (1.0 - max(ring, alley)) * uMix;
    color += mix(vec3(1.2, 1.4, 0.5), vec3(1.4, 0.6, 1.1), hash(floor(cell) + 1.3)) * flower;
    gl_FragColor = vec4(color, 1.0);
  }
`

/* Continents as dots, from dry brown (polluted) to living green (sustainable). */
const landVertex = /* glsl */ `
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vSeed;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vSeed = aSeed;
    gl_PointSize = 30.0 * uPixelRatio / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`
const landFragment = /* glsl */ `
  uniform float uMix;
  varying float vSeed;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    vec3 polluted = mix(vec3(0.5, 0.36, 0.2), vec3(0.32, 0.3, 0.28), vSeed);
    vec3 living = mix(vec3(0.1, 0.75, 0.35), vec3(0.4, 1.4, 0.7), vSeed * vSeed);
    gl_FragColor = vec4(mix(polluted, living, uMix), 1.0);
  }
`

/* Smog rising from the polluted planet. */
const smokeVertex = /* glsl */ `
  uniform float uTime;
  uniform float uAmount;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vAlpha;
  void main() {
    float life = fract(uTime * 0.12 + aSeed);
    vec3 p = position * (1.0 + life * 0.5);
    p.y += life * 0.7;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vAlpha = sin(life * 3.1416) * uAmount;
    gl_PointSize = (120.0 + aSeed * 120.0) * uPixelRatio / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`
const smokeFragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * vAlpha * 0.35;
    gl_FragColor = vec4(vec3(0.35, 0.3, 0.26), a);
  }
`

/* Atmosphere glow: orange smog or clear blue. */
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
  uniform float uMix;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float rim = pow(max(1.0 - abs(dot(vNormal, vView)), 0.0), 2.6);
    vec3 color = mix(vec3(1.4, 0.7, 0.25), vec3(0.4, 1.2, 1.8), uMix);
    gl_FragColor = vec4(color * rim * 1.4, rim);
  }
`

const OCEAN_POLLUTED = new Color('#3b3f2c')
const OCEAN_CLEAN = new Color('#1b5fb8')

const GROWTH = [
  { type: 'turbine', lat: 55, lon: -5 },
  { type: 'turbine', lat: 52, lon: 8 },
  { type: 'turbine', lat: 40, lon: -100 },
  { type: 'tree', lat: -10, lon: -55 },
  { type: 'tree', lat: 0, lon: -70 },
  { type: 'tree', lat: 0, lon: 20 },
  { type: 'tree', lat: 60, lon: 100 },
  { type: 'tree', lat: -25, lon: 135 },
]

/** Little wind turbines and trees that grow on the sustainable planet. */
function Growth({ mixRef }) {
  const groupRef = useRef(null)
  const rotorsRef = useRef([])
  const items = useMemo(
    () =>
      GROWTH.map((item) => {
        const position = latLon(item.lat, item.lon, GLOBE_RADIUS)
        // Stand the item on the sphere: its local "up" along the surface normal.
        const pivot = new Object3D()
        pivot.lookAt(position[0], position[1], position[2])
        pivot.rotateX(Math.PI / 2)
        return { ...item, position, quaternion: pivot.quaternion.clone() }
      }),
    [],
  )
  useFrame((_, delta) => {
    groupRef.current.children.forEach((child) => child.scale.setScalar(Math.max(0.001, mixRef.current)))
    rotorsRef.current.forEach((rotor) => rotor && (rotor.rotation.z += delta * 3))
  })
  return (
    <group ref={groupRef}>
      {items.map((item, i) => {
        return (
          <group key={i} position={item.position} quaternion={item.quaternion}>
            {item.type === 'turbine' ? (
              <group>
                <mesh position-y={0.09}>
                  <cylinderGeometry args={[0.006, 0.009, 0.18, 6]} />
                  <meshStandardMaterial color="#f1f5f9" />
                </mesh>
                <group ref={(el) => (rotorsRef.current[i] = el)} position={[0, 0.18, 0.012]}>
                  {[0, 1, 2].map((b) => (
                    <mesh key={b} rotation-z={(b * Math.PI * 2) / 3}>
                      <boxGeometry args={[0.008, 0.16, 0.003]} />
                      <meshStandardMaterial color="#ffffff" />
                    </mesh>
                  ))}
                </group>
              </group>
            ) : (
              <group>
                <mesh position-y={0.04}>
                  <cylinderGeometry args={[0.008, 0.012, 0.08, 6]} />
                  <meshStandardMaterial color="#6b4423" />
                </mesh>
                <mesh position-y={0.11}>
                  <coneGeometry args={[0.05, 0.12, 8]} />
                  <meshStandardMaterial color="#22c55e" emissive="#15803d" emissiveIntensity={0.5} />
                </mesh>
              </group>
            )}
          </group>
        )
      })}
    </group>
  )
}

/**
 * The interactive planet (§6, Hall 03): polluted or sustainable, with the
 * ecological solutions as clickable points. Selecting one turns the planet
 * until that point faces the visitor.
 */
function EcoPlanet({ mixRef, activeHotspot, onHotspot, reducedMotion, lowPower, t, lang, dir }) {
  const spinRef = useRef(null)
  const oceanRef = useRef(null)
  const landRef = useRef(null)
  const smokeRef = useRef(null)
  const atmosphereRef = useRef(null)
  const pixelRatio = useThree((state) => state.viewport.dpr)
  const land = useLandPoints(lowPower ? 9000 : 16000, GLOBE_RADIUS * 1.005)

  const landUniforms = useMemo(() => ({ uMix: { value: 0 }, uPixelRatio: { value: 1 } }), [])
  const smokeUniforms = useMemo(() => ({ uTime: { value: 0 }, uAmount: { value: 1 }, uPixelRatio: { value: 1 } }), [])
  const atmosphereUniforms = useMemo(() => ({ uMix: { value: 0 } }), [])
  const smoke = useMemo(() => {
    const random = seeded(7)
    const count = lowPower ? 40 : 80
    const positions = new Float32Array(count * 3)
    const seeds = new Float32Array(count)
    for (let i = 0; i < count; i += 1) {
      const p = latLon(random() * 140 - 50, random() * 360 - 180, GLOBE_RADIUS * 1.05)
      positions.set(p, i * 3)
      seeds[i] = random()
    }
    return { positions, seeds }
  }, [lowPower])

  const points = useMemo(() => SOLUTIONS.map((s) => ({ ...s, position: latLon(s.lat, s.lon, GLOBE_RADIUS * 1.04) })), [])
  const active = points.find((p) => p.id === activeHotspot)
  useFaceVisitor(spinRef, active ? Math.atan2(active.position[0], active.position[2]) : null, { idleSpeed: 0.1, reducedMotion })

  useFrame((_, delta) => {
    const m = mixRef.current
    // R3F copies each uniform into the material: update the material's own uniforms.
    oceanRef.current.material.color.copy(OCEAN_POLLUTED).lerp(OCEAN_CLEAN, m)
    atmosphereRef.current.material.uniforms.uMix.value = m
    const landU = landRef.current?.material.uniforms
    if (landU) {
      landU.uMix.value = m
      landU.uPixelRatio.value = pixelRatio
    }
    const smokeU = smokeRef.current.material.uniforms
    smokeU.uAmount.value = 1 - m
    smokeU.uPixelRatio.value = pixelRatio
    if (!reducedMotion) smokeU.uTime.value += delta
  })

  return (
    <group position-y={GLOBE_Y}>
      <group ref={spinRef}>
        <mesh ref={oceanRef}>
          <sphereGeometry args={[GLOBE_RADIUS, 64, 48]} />
          <meshStandardMaterial color="#1b5fb8" roughness={0.35} metalness={0.1} />
        </mesh>
        {land && land.positions.length > 0 && (
          <points ref={landRef}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[land.positions, 3]} />
              <bufferAttribute attach="attributes-aSeed" args={[land.seeds, 1]} />
            </bufferGeometry>
            <shaderMaterial vertexShader={landVertex} fragmentShader={landFragment} uniforms={landUniforms} />
          </points>
        )}
        <Growth mixRef={mixRef} />
        {points.map((point) => (
          <Hotspot
            key={point.id}
            id={point.id}
            position={point.position}
            active={activeHotspot === point.id}
            color={GREEN}
            size={0.1}
            hitRadius={0.3}
            onHotspot={onHotspot}
            reducedMotion={reducedMotion}
            title={t(`hotspots.green.${point.id}.title`)}
            lang={lang}
            dir={dir}
          />
        ))}
      </group>
      <points ref={smokeRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[smoke.positions, 3]} />
          <bufferAttribute attach="attributes-aSeed" args={[smoke.seeds, 1]} />
        </bufferGeometry>
        <shaderMaterial vertexShader={smokeVertex} fragmentShader={smokeFragment} uniforms={smokeUniforms} transparent depthWrite={false} />
      </points>
      <mesh ref={atmosphereRef} scale={1.12}>
        <sphereGeometry args={[GLOBE_RADIUS, 48, 32]} />
        <shaderMaterial vertexShader={atmosphereVertex} fragmentShader={atmosphereFragment} uniforms={atmosphereUniforms} transparent depthWrite={false} blending={AdditiveBlending} side={BackSide} toneMapped={false} />
      </mesh>
      <pointLight color="#fff4d6" intensity={10} distance={6} decay={1.5} position={[0, 2.2, 1.5]} />
    </group>
  )
}

/** Trees along the glass wall (instanced: two draw calls for the whole forest). */
function Forest({ layout }) {
  const trunksRef = useRef(null)
  const crownsRef = useRef(null)
  const trees = useMemo(() => {
    const random = seeded(31)
    const list = []
    for (let i = 0; i < 46; i += 1) {
      const angle = (i / 46) * Math.PI * 2 + random() * 0.08
      if (Math.abs(wrap(angle - layout.exitAngle)) < 0.32) continue
      list.push({ angle, r: layout.roomRadius - 0.6 - random() * 0.9, h: 2.6 + random() * 2.8, w: 0.6 + random() * 0.45 })
    }
    return list
  }, [layout])
  useLayoutEffect(() => {
    const dummy = new Object3D()
    trees.forEach((tree, i) => {
      const x = Math.sin(tree.angle) * tree.r
      const z = Math.cos(tree.angle) * tree.r
      dummy.position.set(x, tree.h * 0.25, z)
      dummy.rotation.set(0, tree.angle, 0)
      dummy.scale.set(1, tree.h * 0.5, 1)
      dummy.updateMatrix()
      trunksRef.current.setMatrixAt(i, dummy.matrix)
      dummy.position.set(x, tree.h * 0.62, z)
      dummy.scale.set(tree.w, tree.h * 0.55, tree.w)
      dummy.updateMatrix()
      crownsRef.current.setMatrixAt(i, dummy.matrix)
    })
    trunksRef.current.instanceMatrix.needsUpdate = true
    crownsRef.current.instanceMatrix.needsUpdate = true
  }, [trees])
  return (
    <group>
      <instancedMesh ref={trunksRef} args={[undefined, undefined, trees.length]}>
        <cylinderGeometry args={[0.07, 0.12, 1, 6]} />
        <meshStandardMaterial color="#5b3a1e" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={crownsRef} args={[undefined, undefined, trees.length]}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#1f7a43" roughness={0.9} emissive="#0d3b20" emissiveIntensity={0.5} flatShading />
      </instancedMesh>
    </group>
  )
}

/** Hall 03 room: a glass biodome garden, with the interactive planet in the centre. */
export function GreenHallRoom({ layout, reducedMotion, lowPower, activeHotspot, onHotspot, mode, t, lang, dir }) {
  const skyRef = useRef(null)
  const floorRef = useRef(null)
  const initialMix = mode === 'sustainable' ? 1 : 0
  const mixRef = useRef(initialMix)
  // Initial values only (the frame loop drives them afterwards).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const skyUniforms = useMemo(() => ({ uMix: { value: initialMix } }), [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const floorUniforms = useMemo(() => ({ uMix: { value: initialMix }, uPath: { value: layout.exhibitRadius } }), [])
  const R = layout.roomRadius

  useFrame((_, delta) => {
    const target = mode === 'sustainable' ? 1 : 0
    mixRef.current += (target - mixRef.current) * (reducedMotion ? 1 : Math.min(1, delta * 1.6))
    // R3F copies each uniform into the material: update the material's own uniforms.
    skyRef.current.material.uniforms.uMix.value = mixRef.current
    floorRef.current.material.uniforms.uMix.value = mixRef.current
  })

  return (
    <group>
      <mesh ref={skyRef}>
        <sphereGeometry args={[70, 32, 16]} />
        <shaderMaterial vertexShader={skyVertex} fragmentShader={skyFragment} uniforms={skyUniforms} side={BackSide} depthWrite={false} />
      </mesh>

      <mesh ref={floorRef} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[R + 0.3, 96]} />
        <shaderMaterial vertexShader={floorVertex} fragmentShader={floorFragment} uniforms={floorUniforms} />
      </mesh>

      {/* Geodesic glass dome */}
      <mesh scale={[R, R * 0.75, R]}>
        <icosahedronGeometry args={[1, 3]} />
        <meshBasicMaterial color={neon(GREEN, 0.9)} wireframe transparent opacity={0.35} toneMapped={false} />
      </mesh>
      <mesh scale={[R - 0.02, (R - 0.02) * 0.75, R - 0.02]}>
        <sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#a7f3d0" transparent opacity={0.06} roughness={0.1} side={BackSide} depthWrite={false} />
      </mesh>
      <mesh position-y={0.1} rotation-x={Math.PI / 2}>
        <torusGeometry args={[R - 0.05, 0.08, 8, 180]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.7} />
      </mesh>

      <Forest layout={layout} />

      {/* Planter around the planet */}
      <mesh position-y={0.25}>
        <cylinderGeometry args={[1.75, 1.85, 0.5, 64]} />
        <meshStandardMaterial color="#5b5550" roughness={0.9} />
      </mesh>
      <mesh position-y={0.51} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[1.62, 64]} />
        <meshStandardMaterial color="#1f5f2d" roughness={1} />
      </mesh>
      <mesh position-y={0.52} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[1.62, 1.7, 96]} />
        <meshBasicMaterial color={neon(GREEN, 2.2)} toneMapped={false} />
      </mesh>
      <mesh position-y={(GLOBE_Y - GLOBE_RADIUS + 0.5) / 2 + 0.25}>
        <cylinderGeometry args={[0.06, 0.12, GLOBE_Y - GLOBE_RADIUS - 0.4, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.3} />
      </mesh>

      <EcoPlanet mixRef={mixRef} activeHotspot={activeHotspot} onHotspot={onHotspot} reducedMotion={reducedMotion} lowPower={lowPower} t={t} lang={lang} dir={dir} />

      {/* Fireflies */}
      <Sparkles count={lowPower ? 30 : 80} scale={[R * 1.7, 3.5, R * 1.7]} position={[0, 1.8, 0]} size={2.4} speed={reducedMotion ? 0 : 0.3} color={neon('#d9f99d', 2)} opacity={0.8} />
      <hemisphereLight args={['#fef3c7', '#14532d', 0.5]} />
    </group>
  )
}
