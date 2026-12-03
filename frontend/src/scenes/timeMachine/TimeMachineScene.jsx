import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { AdditiveBlending, BackSide, BoxGeometry, Color, DoubleSide, InstancedBufferAttribute, Object3D, Vector3 } from 'three'
import { YEARS } from '../../data/timeMachine'
import { neon } from '../core/neon'
import { SceneEffects } from '../core/SceneEffects'
import { seeded } from '../halls/shared'

/*
 * Time Machine diorama (EF-07): one small city seen from above, whose
 * environment changes with the chosen year. `era` is a float from 0 (2006)
 * to 4 (2046) that glides toward the chosen stop, so every element morphs:
 *   sky & smog → buildings grow and light up → wind turbines (2016) →
 *   solar fields and trees (2026) → green towers and drones (2036) →
 *   maglev ring, floating gardens and aurora (2046).
 * Shaders avoid `pow` with negative bases (NaN on Apple GPUs, see halls).
 */

const CAMERA = { position: [0, 7, 18], fov: 45, near: 0.1, far: 200 }
const DPR = [1, 1.75]
const DPR_LOW = [1, 1.25]
const GL = { antialias: false, powerPreference: 'high-performance' }

const colors = (list) => list.map((hex) => new Color(hex))
const PALETTE = {
  skyTop: colors(['#21161f', '#0b1233', '#050c26', '#03181c', '#0d0826']),
  skyBottom: colors(['#b8683c', '#55479a', '#1d4c7d', '#1c8269', '#7240b8']),
  fog: colors(['#5a3a2e', '#2d2a55', '#14284a', '#123a35', '#2a1d52']),
  ground: colors(['#3a3433', '#2a2d38', '#1e2833', '#1b3529', '#1a2040']),
  building: colors(['#2a2426', '#1f2130', '#18202d', '#16261f', '#161a33']),
  window: colors(['#ffb35c', '#ffd28a', '#bfe9ff', '#9dffd0', '#c9a6ff']),
  sun: colors(['#ff9c5c', '#c6b2ff', '#9fd4ff', '#a8ffd8', '#d8b8ff']),
  accent: colors(YEARS.map((y) => y.accent)),
}
const FOG_DENSITY = [0.034, 0.026, 0.018, 0.012, 0.009]
const LIT = [0.3, 0.42, 0.55, 0.5, 0.62]
const STARS = [0.05, 0.25, 0.45, 0.75, 1]

const clamp01 = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => x * x * (3 - 2 * x)
/** 0 before `start − 1`, 1 from `start` on, eased in between. */
const appear = (era, start) => smooth(clamp01(era - start + 1))
function sampleColor(list, era, out) {
  const i = Math.min(list.length - 2, Math.floor(era))
  return out.copy(list[i]).lerp(list[i + 1], era - i)
}
function sampleNumber(list, era) {
  const i = Math.min(list.length - 2, Math.floor(era))
  return list[i] + (list[i + 1] - list[i]) * (era - i)
}

const dummy = new Object3D()
const tmpColor = new Color()

/* ---------- sky ---------- */
const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const skyFragment = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uBottom;
  uniform vec3 uAuroraColor;
  uniform float uAurora;
  uniform float uStars;
  uniform float uTime;
  varying vec3 vDir;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  void main() {
    float h = vDir.y;
    vec3 col = mix(uBottom, uTop, smoothstep(-0.05, 0.55, h));
    float star = step(0.9965, hash(floor(vDir * 160.0))) * smoothstep(0.08, 0.35, h);
    col += vec3(star) * uStars;
    float a = sin(vDir.x * 6.0 + uTime * 0.25) * 0.5 + 0.5;
    float b = sin(vDir.z * 9.0 - uTime * 0.18 + a * 3.0) * 0.5 + 0.5;
    float band = smoothstep(0.1, 0.28, h) * (1.0 - smoothstep(0.3, 0.62, h));
    col += uAuroraColor * a * b * band * uAurora;
    gl_FragColor = vec4(col, 1.0);
  }
`

function Sky({ eraRef }) {
  const ref = useRef(null)
  const uniforms = useMemo(
    () => ({
      uTop: { value: new Color() },
      uBottom: { value: new Color() },
      uAuroraColor: { value: new Color('#5dffc8') },
      uAurora: { value: 0 },
      uStars: { value: 0 },
      uTime: { value: 0 },
    }),
    [],
  )
  useFrame(({ clock }) => {
    const era = eraRef.current
    const u = ref.current.material.uniforms
    sampleColor(PALETTE.skyTop, era, u.uTop.value)
    sampleColor(PALETTE.skyBottom, era, u.uBottom.value)
    u.uAuroraColor.value.set(era > 3.5 ? '#b78cff' : '#5dffc8').lerp(tmpColor.set('#2ee6ff'), 0.3)
    u.uAurora.value = appear(era, 3) * 0.55 + appear(era, 4) * 0.35
    u.uStars.value = sampleNumber(STARS, era)
    u.uTime.value = clock.elapsedTime
  })
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[80, 48, 24]} />
      <shaderMaterial vertexShader={skyVertex} fragmentShader={skyFragment} uniforms={uniforms} side={BackSide} depthWrite={false} />
    </mesh>
  )
}

/* ---------- buildings ---------- */
const buildingVertex = /* glsl */ `
  attribute float aSeed;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vSeed;
  void main() {
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormalW = normalize(mat3(modelMatrix * instanceMatrix) * normal);
    vSeed = aSeed;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
const buildingFragment = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uWindow;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uLit;
  uniform float uGreen;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying float vSeed;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    bool green = vSeed < uGreen;
    vec3 col;
    if (vNormalW.y > 0.5) {
      col = green ? vec3(0.1, 0.38, 0.2) : uBase * 1.4;
    } else {
      float u = abs(vNormalW.x) > abs(vNormalW.z) ? vWorld.z : vWorld.x;
      vec2 cell = vec2(u / 0.3, vWorld.y / 0.34);
      vec2 f = fract(cell);
      float window = step(0.25, f.x) * step(f.x, 0.75) * step(0.3, f.y) * step(f.y, 0.75);
      float lit = step(1.0 - uLit, hash(floor(cell) + vSeed * 37.0));
      col = uBase + uWindow * window * lit * 0.9;
      if (green) {
        float band = step(0.72, fract(vWorld.y / 0.7));
        col = mix(col, vec3(0.12, 0.5, 0.25), band * 0.85);
      }
    }
    float d = length(vWorld - cameraPosition);
    float fog = 1.0 - exp(-d * d * uFogDensity * uFogDensity);
    gl_FragColor = vec4(mix(col, uFogColor, clamp(fog, 0.0, 1.0)), 1.0);
  }
`

function useBuildings(lowPower) {
  return useMemo(() => {
    const random = seeded(2006)
    const list = []
    const target = lowPower ? 60 : 95
    let guard = 0
    while (list.length < target && guard < 2000) {
      guard += 1
      const inner = random() < 0.55
      const r = inner ? 2.3 + random() * 3.5 : 7.6 + random() * 4.2
      const angle = random() * Math.PI * 2
      const x = Math.sin(angle) * r
      const z = Math.cos(angle) * r
      const w = 0.45 + random() * 0.5
      if (list.some((b) => Math.hypot(b.x - x, b.z - z) < (b.w + w) * 0.75)) continue
      const birth = random() < 0.65 ? 0 : 0.5 + random() * 3.2
      const h0 = 0.35 + random() * (inner ? 1.1 : 0.7)
      const growth = 0.08 + random() * (inner ? 0.32 : 0.18)
      list.push({ x, z, w, d: 0.45 + random() * 0.5, birth, h0, growth, ry: random() * Math.PI, seed: random() })
    }
    return list
  }, [lowPower])
}

function Buildings({ eraRef, lowPower }) {
  const ref = useRef(null)
  const buildings = useBuildings(lowPower)
  const geometry = useMemo(() => {
    const geo = new BoxGeometry(1, 1, 1)
    geo.translate(0, 0.5, 0)
    geo.setAttribute('aSeed', new InstancedBufferAttribute(Float32Array.from(buildings, (b) => b.seed), 1))
    return geo
  }, [buildings])
  useEffect(() => () => geometry.dispose(), [geometry])
  const uniforms = useMemo(
    () => ({
      uBase: { value: new Color() },
      uWindow: { value: new Color() },
      uFogColor: { value: new Color() },
      uFogDensity: { value: 0.03 },
      uLit: { value: 0.4 },
      uGreen: { value: 0 },
    }),
    [],
  )
  const last = useRef(-1)
  useFrame(({ scene }) => {
    const era = eraRef.current
    const mesh = ref.current
    const u = mesh.material.uniforms
    sampleColor(PALETTE.building, era, u.uBase.value)
    sampleColor(PALETTE.window, era, u.uWindow.value)
    u.uFogColor.value.copy(scene.fog.color)
    u.uFogDensity.value = scene.fog.density
    u.uLit.value = sampleNumber(LIT, era)
    u.uGreen.value = appear(era, 3) * 0.4 + appear(era, 4) * 0.25
    if (Math.abs(last.current - era) < 0.0005) return
    last.current = era
    buildings.forEach((b, i) => {
      const born = smooth(clamp01((era - b.birth) * 1.5 + 1))
      const height = b.h0 * (1 + era * b.growth) * Math.max(born, 0.001)
      dummy.position.set(b.x, 0, b.z)
      dummy.rotation.set(0, b.ry, 0)
      dummy.scale.set(b.w, height, b.d)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, buildings.length]} frustumCulled={false}>
      <shaderMaterial vertexShader={buildingVertex} fragmentShader={buildingFragment} uniforms={uniforms} />
    </instancedMesh>
  )
}

/* ---------- ground, road and traffic ---------- */
function Ground({ eraRef }) {
  const ref = useRef(null)
  useFrame(() => sampleColor(PALETTE.ground, eraRef.current, ref.current.material.color))
  return (
    <group>
      <mesh ref={ref} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[13.5, 96]} />
        <meshStandardMaterial roughness={0.95} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
        <ringGeometry args={[6.35, 7.15, 128]} />
        <meshStandardMaterial color="#101219" roughness={0.8} />
      </mesh>
      <mesh position-y={-0.3}>
        <cylinderGeometry args={[13.5, 12.6, 0.6, 96, 1, true]} />
        <meshStandardMaterial color="#0b0d16" side={DoubleSide} />
      </mesh>
    </group>
  )
}

function Traffic({ eraRef, reducedMotion }) {
  const ref = useRef(null)
  const cars = useMemo(() => {
    const random = seeded(16)
    return Array.from({ length: 36 }, (_, i) => ({ angle: (i / 36) * Math.PI * 2 + random() * 0.1, lane: i % 2 ? 6.55 : 6.95, speed: (i % 2 ? 1 : -1) * (0.08 + random() * 0.05) }))
  }, [])
  useFrame(({ clock }) => {
    const era = eraRef.current
    const mesh = ref.current
    // Cars thin out after 2026 and disappear by 2046.
    const amount = 1 - appear(era, 3) * 0.6 - appear(era, 4) * 0.4
    const t = reducedMotion ? 0 : clock.elapsedTime
    cars.forEach((car, i) => {
      const angle = car.angle + t * car.speed
      const shown = i / cars.length < amount ? 1 : 0.0001
      dummy.position.set(Math.sin(angle) * car.lane, 0.08, Math.cos(angle) * car.lane)
      dummy.rotation.set(0, angle + Math.PI / 2, 0)
      dummy.scale.setScalar(shown)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    sampleColor(PALETTE.window, era, mesh.material.color).multiplyScalar(2.2)
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, cars.length]} frustumCulled={false}>
      <boxGeometry args={[0.28, 0.1, 0.14]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

/* ---------- 2016: wind turbines ---------- */
function Turbines({ eraRef, reducedMotion }) {
  const groupRef = useRef(null)
  const rotorsRef = useRef([])
  const angles = [0.3, 1.5, 2.6, 3.9, 5.1]
  useFrame((_, delta) => {
    const s = appear(eraRef.current, 1)
    groupRef.current.children.forEach((child) => child.scale.setScalar(Math.max(s, 0.0001)))
    if (!reducedMotion) rotorsRef.current.forEach((rotor) => rotor && (rotor.rotation.z += delta * 1.6))
  })
  return (
    <group ref={groupRef}>
      {angles.map((angle, i) => (
        <group key={angle} position={[Math.sin(angle) * 12.4, 0, Math.cos(angle) * 12.4]} rotation-y={angle}>
          <mesh position-y={1.3}>
            <cylinderGeometry args={[0.04, 0.08, 2.6, 8]} />
            <meshStandardMaterial color="#d9dde8" roughness={0.5} />
          </mesh>
          <group
            position={[0, 2.6, 0.12]}
            ref={(el) => {
              rotorsRef.current[i] = el
            }}
          >
            {[0, 1, 2].map((b) => (
              <mesh key={b} rotation-z={(b * Math.PI * 2) / 3} position={[0, 0, 0]}>
                <boxGeometry args={[0.07, 1.6, 0.02]} />
                <meshStandardMaterial color="#eef1f7" />
              </mesh>
            ))}
            <mesh>
              <sphereGeometry args={[0.08, 12, 8]} />
              <meshBasicMaterial color={neon('#ff5f5f', 2.2)} toneMapped={false} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}

/* ---------- 2026: solar fields ---------- */
function SolarFields({ eraRef }) {
  const ref = useRef(null)
  const panels = useMemo(() => {
    const list = []
    ;[0.9, 2.05, 3.25, 4.5, 5.75].forEach((angle) => {
      for (let i = 0; i < 9; i += 1) {
        const col = (i % 3) - 1
        const row = Math.floor(i / 3) - 1
        const r = 12 + row * 0.42
        const a = angle + col * 0.045
        list.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, ry: a })
      }
    })
    return list
  }, [])
  useFrame(() => {
    const s = Math.max(appear(eraRef.current, 2), 0.0001)
    panels.forEach((p, i) => {
      dummy.position.set(p.x, 0.15 * s, p.z)
      dummy.rotation.set(-0.5, p.ry, 0)
      dummy.scale.setScalar(s)
      dummy.updateMatrix()
      ref.current.setMatrixAt(i, dummy.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, panels.length]} frustumCulled={false}>
      <boxGeometry args={[0.5, 0.02, 0.32]} />
      <meshStandardMaterial color="#1a3a8a" emissive="#2a5bd6" emissiveIntensity={0.35} metalness={0.6} roughness={0.25} />
    </instancedMesh>
  )
}

/* ---------- 2026 → 2046: trees ---------- */
function Trees({ eraRef, lowPower }) {
  const ref = useRef(null)
  const trees = useMemo(() => {
    const random = seeded(2026)
    return Array.from({ length: lowPower ? 90 : 160 }, () => {
      const r = 1.6 + random() * 11.5
      const angle = random() * Math.PI * 2
      return { x: Math.sin(angle) * r, z: Math.cos(angle) * r, start: 1.6 + random() * 2.4, size: 0.18 + random() * 0.22 }
    }).filter((tree) => Math.abs(Math.hypot(tree.x, tree.z) - 6.75) > 0.55)
  }, [lowPower])
  useLayoutEffect(() => {
    const green = new Color()
    trees.forEach((tree, i) => ref.current.setColorAt(i, green.setHSL(0.36 + tree.size * 0.2, 0.55, 0.28 + tree.size * 0.3)))
    ref.current.instanceColor.needsUpdate = true
  }, [trees])
  const last = useRef(-1)
  useFrame(() => {
    const era = eraRef.current
    if (Math.abs(last.current - era) < 0.0005) return
    last.current = era
    trees.forEach((tree, i) => {
      const s = smooth(clamp01((era - tree.start) * 1.6)) * tree.size
      dummy.position.set(tree.x, s * 1.1, tree.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(Math.max(s, 0.0001))
      dummy.updateMatrix()
      ref.current.setMatrixAt(i, dummy.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, trees.length]} frustumCulled={false}>
      <coneGeometry args={[1, 2.2, 7]} />
      <meshStandardMaterial roughness={0.8} />
    </instancedMesh>
  )
}

/* ---------- 2036: drones ---------- */
function Drones({ eraRef, reducedMotion }) {
  const ref = useRef(null)
  const drones = useMemo(() => {
    const random = seeded(2036)
    return Array.from({ length: 28 }, () => ({ r: 3 + random() * 7, y: 2.2 + random() * 2.6, phase: random() * Math.PI * 2, speed: (random() < 0.5 ? -1 : 1) * (0.15 + random() * 0.25) }))
  }, [])
  useFrame(({ clock }) => {
    const s = Math.max(appear(eraRef.current, 3), 0.0001)
    const t = reducedMotion ? 0 : clock.elapsedTime
    drones.forEach((d, i) => {
      const a = d.phase + t * d.speed
      dummy.position.set(Math.sin(a) * d.r, d.y + Math.sin(t * 1.3 + d.phase) * 0.15, Math.cos(a) * d.r)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(s)
      dummy.updateMatrix()
      ref.current.setMatrixAt(i, dummy.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, drones.length]} frustumCulled={false}>
      <sphereGeometry args={[0.06, 8, 6]} />
      <meshBasicMaterial color={neon('#7dfcff', 3)} toneMapped={false} />
    </instancedMesh>
  )
}

/* ---------- 2046: maglev ring and floating gardens ---------- */
function Maglev({ eraRef, reducedMotion }) {
  const groupRef = useRef(null)
  const podsRef = useRef(null)
  useFrame((_, delta) => {
    const s = appear(eraRef.current, 4)
    groupRef.current.position.y = 3.4 - (1 - s) * 5
    groupRef.current.scale.setScalar(Math.max(s, 0.0001))
    if (!reducedMotion) podsRef.current.rotation.y += delta * 0.35
  })
  return (
    <group ref={groupRef}>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[9.2, 0.05, 8, 160]} />
        <meshBasicMaterial color={neon('#b58cff', 2.6)} toneMapped={false} />
      </mesh>
      <group ref={podsRef}>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2
          return (
            <mesh key={i} position={[Math.sin(a) * 9.2, 0.12, Math.cos(a) * 9.2]} rotation-y={a + Math.PI / 2}>
              <capsuleGeometry args={[0.1, 0.5, 4, 8]} />
              <meshBasicMaterial color={neon('#e8ddff', 2.4)} toneMapped={false} />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}

function FloatingGardens({ eraRef, reducedMotion }) {
  const refs = useRef([])
  const gardens = [
    { angle: 0.8, r: 9.5, y: 5.4, size: 1 },
    { angle: 2.9, r: 10.5, y: 6.2, size: 0.8 },
    { angle: 4.7, r: 9, y: 5.8, size: 1.1 },
  ]
  useFrame(({ clock }) => {
    const s = appear(eraRef.current, 4)
    const t = reducedMotion ? 0 : clock.elapsedTime
    gardens.forEach((g, i) => {
      const el = refs.current[i]
      if (!el) return
      el.position.y = g.y + Math.sin(t * 0.6 + i) * 0.15 - (1 - s) * 7
      el.scale.setScalar(Math.max(s * g.size, 0.0001))
    })
  })
  return gardens.map((g, i) => (
    <group
      key={g.angle}
      ref={(el) => {
        refs.current[i] = el
      }}
      position={[Math.sin(g.angle) * g.r, g.y, Math.cos(g.angle) * g.r]}
    >
      <mesh rotation-x={Math.PI}>
        <coneGeometry args={[0.9, 1.4, 7]} />
        <meshStandardMaterial color="#3b2f3f" roughness={0.9} flatShading />
      </mesh>
      <mesh position-y={0.72}>
        <cylinderGeometry args={[0.9, 0.9, 0.06, 7]} />
        <meshStandardMaterial color="#2f8f55" />
      </mesh>
      <mesh position-y={1.05}>
        <coneGeometry args={[0.28, 0.7, 7]} />
        <meshStandardMaterial color="#3fb36b" />
      </mesh>
      <mesh position-y={0.6}>
        <torusGeometry args={[0.95, 0.025, 6, 48]} />
        <meshBasicMaterial color={neon('#5dffc8', 2.4)} toneMapped={false} />
      </mesh>
    </group>
  ))
}

/* ---------- the time machine itself, at the centre ---------- */
function Machine({ eraRef, pulseRef, reducedMotion }) {
  const ringsRef = useRef([])
  const beamRef = useRef(null)
  const pulseMeshRef = useRef(null)
  const coreRef = useRef(null)
  useFrame(({ clock }, delta) => {
    const era = eraRef.current
    const accent = sampleColor(PALETTE.accent, era, tmpColor)
    beamRef.current.material.color.copy(accent).multiplyScalar(0.6)
    coreRef.current.material.color.copy(accent).multiplyScalar(2.6)
    ringsRef.current.forEach((ring, i) => {
      if (!ring) return
      ring.material.color.copy(accent).multiplyScalar(2.2)
      if (!reducedMotion) ring.rotation.z += delta * (0.4 + i * 0.25) * (i % 2 ? -1 : 1)
    })
    // Shock wave when the year changes.
    const p = pulseRef.current
    const wave = pulseMeshRef.current
    wave.visible = p > 0.001
    if (wave.visible) {
      const k = 1 - p
      wave.scale.setScalar(0.5 + k * 16)
      wave.material.opacity = p * 0.9
      wave.material.color.copy(accent).multiplyScalar(2)
    }
    if (!reducedMotion) coreRef.current.position.y = 1.5 + Math.sin(clock.elapsedTime * 1.2) * 0.08
  })
  return (
    <group>
      <mesh position-y={0.12}>
        <cylinderGeometry args={[1.2, 1.35, 0.24, 48]} />
        <meshStandardMaterial color="#141a2c" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh ref={beamRef} position-y={4}>
        <cylinderGeometry args={[0.18, 0.5, 8, 32, 1, true]} />
        <meshBasicMaterial transparent opacity={0.35} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} toneMapped={false} />
      </mesh>
      <mesh ref={coreRef} position-y={1.5}>
        <octahedronGeometry args={[0.32, 0]} />
        <meshBasicMaterial toneMapped={false} />
      </mesh>
      {[0.75, 0.95, 1.15].map((radius, i) => (
        <mesh
          key={radius}
          position-y={1.5}
          rotation={[Math.PI / 2 + (i - 1) * 0.5, i * 0.6, 0]}
          ref={(el) => {
            ringsRef.current[i] = el
          }}
        >
          <torusGeometry args={[radius, 0.02, 6, 96]} />
          <meshBasicMaterial toneMapped={false} />
        </mesh>
      ))}
      <mesh ref={pulseMeshRef} rotation-x={-Math.PI / 2} position-y={0.05} visible={false}>
        <ringGeometry args={[0.9, 1, 96]} />
        <meshBasicMaterial transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  )
}

/* ---------- camera, light, fog: driven by the era ---------- */
const lookTarget = new Vector3()
const right = new Vector3()
const UP = new Vector3(0, 1, 0)

function EraDriver({ index, eraRef, pulseRef, reducedMotion, panelSide }) {
  const sunRef = useRef(null)
  const hemiRef = useRef(null)
  const orbit = useRef(0.6)
  useFrame(({ camera, scene, size }, delta) => {
    const dt = Math.min(delta, 0.1)
    const era = eraRef.current
    eraRef.current = reducedMotion ? index : era + (index - era) * Math.min(1, dt * 1.6)
    pulseRef.current = Math.max(0, pulseRef.current - dt * 0.7)

    const next = eraRef.current
    sampleColor(PALETTE.fog, next, scene.fog.color)
    scene.fog.density = sampleNumber(FOG_DENSITY, next)
    sampleColor(PALETTE.sun, next, sunRef.current.color)
    sampleColor(PALETTE.skyBottom, next, hemiRef.current.color)

    // Camera: slow orbit; during a jump it dives in and the lens widens.
    const jump = clamp01(Math.abs(index - next))
    if (!reducedMotion) orbit.current += dt * 0.04
    const portrait = size.width < size.height
    const radius = (portrait ? 30 : 21) - jump * 4
    camera.position.set(Math.sin(orbit.current) * radius, (portrait ? 13 : 10) - jump * 2, Math.cos(orbit.current) * radius)
    lookTarget.set(0, portrait ? 3.5 : 0.6, 0)
    // On wide screens the text panel covers one side: shift the city to the other.
    if (!portrait && panelSide) {
      right.subVectors(lookTarget, camera.position).cross(UP).normalize()
      lookTarget.addScaledVector(right, panelSide * 3.6)
    }
    camera.lookAt(lookTarget)
    const fov = 45 + jump * 14
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  })
  return (
    <>
      <ambientLight intensity={0.35} />
      <hemisphereLight ref={hemiRef} args={['#ffffff', '#0b0d16', 0.55]} />
      <directionalLight ref={sunRef} position={[-8, 10, 6]} intensity={1.4} />
    </>
  )
}

function World({ index, reducedMotion, lowPower, panelSide }) {
  const eraRef = useRef(index)
  const pulseRef = useRef(0)
  useEffect(() => {
    pulseRef.current = 1
  }, [index])
  const props = { eraRef, reducedMotion }
  return (
    <>
      <fogExp2 attach="fog" args={['#14284a', 0.03]} />
      <EraDriver index={index} eraRef={eraRef} pulseRef={pulseRef} reducedMotion={reducedMotion} panelSide={panelSide} />
      <Sky eraRef={eraRef} />
      <Ground eraRef={eraRef} />
      <Buildings eraRef={eraRef} lowPower={lowPower} />
      <Traffic {...props} />
      <Turbines {...props} />
      <SolarFields eraRef={eraRef} />
      <Trees eraRef={eraRef} lowPower={lowPower} />
      <Drones {...props} />
      <Maglev {...props} />
      <FloatingGardens {...props} />
      <Machine {...props} pulseRef={pulseRef} />
    </>
  )
}

/**
 * `index`: chosen stop in YEARS (0 → 2006 … 4 → 2046).
 * `paused`: stops rendering while an artifact card (own 3D viewer) is open.
 * `panelSide`: 1 when the text panel is on the right (LTR), −1 on the left (RTL).
 */
export default function TimeMachineScene({ index, reducedMotion, lowPower, mobile, panelSide = 1, paused, onContextLost }) {
  return (
    <Canvas
      camera={CAMERA}
      dpr={lowPower || mobile ? DPR_LOW : DPR}
      gl={GL}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault()
          onContextLost?.()
        })
      }}
      frameloop={paused ? 'never' : 'always'}
      aria-hidden="true"
    >
      <World index={index} reducedMotion={reducedMotion} lowPower={lowPower || mobile} panelSide={panelSide} />
      <SceneEffects lowPower={lowPower} mobile={mobile} bloomIntensity={0.9} />
    </Canvas>
  )
}
