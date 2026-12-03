import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Edges, Sparkles, Stars } from '@react-three/drei'
import { AdditiveBlending, BackSide, DoubleSide, Object3D } from 'three'
import { neon } from '../../core/neon'
import { Hotspot } from '../Hotspot'
import { seeded, useFaceVisitor, useShaderTime, wrap } from '../shared'
import { BUILDINGS, TABLE_HEIGHT, TABLE_RADIUS } from './layout'

const GOLD = '#e9b949'
const CYAN = '#2ee6ff'
const BALUSTRADE = 1

/* Dusk sky: deep indigo above, a gold and rose glow on the horizon. */
const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const skyFragment = /* glsl */ `
  varying vec3 vDir;
  void main() {
    float h = vDir.y;
    vec3 top = vec3(0.04, 0.03, 0.12);
    vec3 mid = vec3(0.22, 0.1, 0.28);
    vec3 horizon = vec3(0.95, 0.55, 0.25);
    vec3 color = mix(horizon, mid, smoothstep(-0.02, 0.18, h));
    color = mix(color, top, smoothstep(0.15, 0.7, h));
    gl_FragColor = vec4(color, 1.0);
  }
`

/* Plaza floor: large stone tiles with gold seams and inlaid rings. */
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
  void main() {
    float r = length(vPos);
    vec2 tile = vPos / 1.5;
    vec2 g = abs(fract(tile) - 0.5);
    float seam = smoothstep(0.015, 0.0, 0.5 - max(g.x, g.y));
    float shade = hash(floor(tile));
    vec3 stone = mix(vec3(0.16, 0.14, 0.17), vec3(0.22, 0.19, 0.21), shade);
    vec3 color = stone + vec3(0.9, 0.7, 0.3) * seam * 0.25;
    float rings = smoothstep(0.05, 0.0, abs(r - 3.2)) + smoothstep(0.04, 0.0, abs(r - 5.6)) + smoothstep(0.04, 0.0, abs(r - 9.4));
    float wave = 0.6 + 0.4 * sin(uTime * 1.2 - r * 0.8);
    color += vec3(1.4, 1.0, 0.4) * rings * wave * 0.6;
    color += vec3(0.5, 0.35, 0.12) * smoothstep(3.0, 2.0, r) * 0.35;
    gl_FragColor = vec4(color, 1.0);
  }
`

/* Skyline towers with lit windows (instanced). */
const towerVertex = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormalW;
  void main() {
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormalW = normalize(mat3(modelMatrix * instanceMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
const towerFragment = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormalW;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec3 base = vec3(0.05, 0.04, 0.09);
    if (abs(vNormalW.y) > 0.5) { gl_FragColor = vec4(base, 1.0); return; }
    float u = abs(vNormalW.x) > abs(vNormalW.z) ? vWorld.z : vWorld.x;
    vec2 cell = vec2(u / 0.9, vWorld.y / 1.1);
    vec2 f = fract(cell);
    float window = step(0.3, f.x) * step(f.x, 0.75) * step(0.3, f.y) * step(f.y, 0.8);
    float lit = step(0.55, hash(floor(cell) + floor(vWorld.xz * 0.1)));
    vec3 warm = mix(vec3(1.4, 0.9, 0.45), vec3(0.6, 1.1, 1.5), step(0.85, hash(floor(cell) * 1.7)));
    gl_FragColor = vec4(base + warm * window * lit * 0.8, 1.0);
  }
`

/** The city beyond the balustrade: instanced towers with lit windows. */
function Skyline({ layout, lowPower }) {
  const towersRef = useRef(null)
  const towers = useMemo(() => {
    const random = seeded(2046)
    const list = []
    const count = lowPower ? 70 : 130
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2
      const r = layout.roomRadius + 5 + random() * 30
      list.push({ x: Math.sin(angle) * r, z: Math.cos(angle) * r, w: 1.5 + random() * 2.5, d: 1.5 + random() * 2.5, h: 4 + random() * (r > 25 ? 26 : 12), ry: random() * Math.PI })
    }
    return list
  }, [layout, lowPower])
  const uniforms = useMemo(() => ({}), [])
  useLayoutEffect(() => {
    const dummy = new Object3D()
    towers.forEach((tower, i) => {
      dummy.position.set(tower.x, tower.h / 2, tower.z)
      dummy.rotation.set(0, tower.ry, 0)
      dummy.scale.set(tower.w, tower.h, tower.d)
      dummy.updateMatrix()
      towersRef.current.setMatrixAt(i, dummy.matrix)
    })
    towersRef.current.instanceMatrix.needsUpdate = true
  }, [towers])
  return (
    <instancedMesh ref={towersRef} args={[undefined, undefined, towers.length]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <shaderMaterial vertexShader={towerVertex} fragmentShader={towerFragment} uniforms={uniforms} />
    </instancedMesh>
  )
}

/** Street lamps along the balustrade, leaving the exit free. */
function Lamps({ layout }) {
  const lamps = useMemo(() => {
    const list = []
    for (let i = 0; i < 16; i += 1) {
      const angle = ((i + 0.5) / 16) * Math.PI * 2
      if (Math.abs(wrap(angle - layout.exitAngle)) > 0.3) list.push(angle)
    }
    return list
  }, [layout])
  const r = layout.roomRadius - 0.4
  return lamps.map((angle) => (
    <group key={angle} position={[Math.sin(angle) * r, 0, Math.cos(angle) * r]}>
      <mesh position-y={1.6}>
        <cylinderGeometry args={[0.04, 0.06, 3.2, 8]} />
        <meshStandardMaterial color="#2a2433" metalness={0.8} roughness={0.4} />
      </mesh>
      <mesh position-y={3.25}>
        <sphereGeometry args={[0.16, 16, 12]} />
        <meshBasicMaterial color={neon('#ffd58a', 2.4)} toneMapped={false} />
      </mesh>
    </group>
  ))
}

/** Holographic material of the model city (gold glass with glowing edges). */
function HoloBlock({ size, position, color = GOLD, opacity = 0.18 }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={neon(color, 1.2)} transparent opacity={opacity} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      <Edges color={neon(color, 2.2)} />
    </mesh>
  )
}

/** The five featured buildings, each with its own shape. */
function Building({ building, active, trainRef }) {
  const color = active ? '#ffffff' : GOLD
  switch (building.id) {
    case 'tower':
      return (
        <group>
          {[0, 1, 2, 3, 4].map((i) => (
            <HoloBlock key={i} size={[0.32 - i * 0.03, 0.24, 0.32 - i * 0.03]} position={[0, 0.12 + i * 0.25, 0]} color={i % 2 ? '#34d399' : color} />
          ))}
        </group>
      )
    case 'transit':
      return (
        <group>
          <HoloBlock size={[0.7, 0.22, 0.3]} position={[0, 0.11, 0]} color={color} />
          <mesh position-y={0.28} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.2, 0.2, 0.7, 24, 1, true, 0, Math.PI]} />
            <meshBasicMaterial color={neon(CYAN, 1.2)} transparent opacity={0.25} side={DoubleSide} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
          </mesh>
          <mesh ref={trainRef} position-y={0.05}>
            <capsuleGeometry args={[0.04, 0.16, 4, 12]} />
            <meshBasicMaterial color={neon(CYAN, 2.8)} toneMapped={false} />
          </mesh>
        </group>
      )
    case 'school':
      return (
        <group>
          <HoloBlock size={[0.55, 0.2, 0.4]} position={[0, 0.1, 0]} color={color} />
          <mesh position-y={0.2}>
            <sphereGeometry args={[0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshBasicMaterial color={neon(CYAN, 1.6)} wireframe toneMapped={false} />
          </mesh>
        </group>
      )
    case 'farm':
      return (
        <group>
          {[0, 1, 2, 3].map((i) => (
            <group key={i}>
              <HoloBlock size={[0.38, 0.18, 0.38]} position={[0, 0.1 + i * 0.2, 0]} color={color} opacity={0.1} />
              <mesh position-y={0.04 + i * 0.2}>
                <boxGeometry args={[0.32, 0.04, 0.32]} />
                <meshBasicMaterial color={neon('#4ade80', 1.8)} toneMapped={false} />
              </mesh>
            </group>
          ))}
        </group>
      )
    default:
      // energy: solar field and neighbourhood battery
      return (
        <group>
          {[-0.24, -0.08, 0.08, 0.24].flatMap((x) =>
            [-0.08, 0.08].map((z) => (
              <mesh key={`${x}${z}`} position={[x, 0.06, z]} rotation-x={-0.5}>
                <boxGeometry args={[0.13, 0.008, 0.12]} />
                <meshBasicMaterial color={neon('#60a5fa', 1.6)} toneMapped={false} />
              </mesh>
            )),
          )}
          <HoloBlock size={[0.14, 0.22, 0.14]} position={[0.42, 0.11, 0]} color={color} />
        </group>
      )
  }
}

/**
 * The holographic city (§6, Hall 06): a model city on a round table; select
 * a building to see the technologies it uses. Turns to show the selected
 * building to the visitor.
 */
function HoloCity({ activeHotspot, onHotspot, reducedMotion, t, lang, dir }) {
  const cityRef = useRef(null)
  const trainRef = useRef(null)
  const blocksRef = useRef(null)
  const active = BUILDINGS.find((b) => b.id === activeHotspot)
  useFaceVisitor(cityRef, active ? Math.atan2(active.x, active.z) : null, { idleSpeed: 0.05, reducedMotion })

  // Ordinary blocks around the featured buildings.
  const blocks = useMemo(() => {
    const random = seeded(6)
    const list = []
    while (list.length < 46) {
      const x = (random() - 0.5) * 3.4
      const z = (random() - 0.5) * 3.4
      if (Math.hypot(x, z) > TABLE_RADIUS - 0.3) continue
      if (BUILDINGS.some((b) => Math.hypot(b.x - x, b.z - z) < 0.45)) continue
      list.push({ x, z, h: 0.08 + random() ** 2 * 0.6, w: 0.1 + random() * 0.12 })
    }
    return list
  }, [])
  useLayoutEffect(() => {
    const dummy = new Object3D()
    blocks.forEach((b, i) => {
      dummy.position.set(b.x, b.h / 2, b.z)
      dummy.scale.set(b.w, b.h, b.w)
      dummy.updateMatrix()
      blocksRef.current.setMatrixAt(i, dummy.matrix)
    })
    blocksRef.current.instanceMatrix.needsUpdate = true
  }, [blocks])

  useFrame(({ clock }) => {
    if (reducedMotion || !trainRef.current) return
    trainRef.current.position.x = Math.sin(clock.elapsedTime * 0.8) * 0.28
  })

  return (
    <group ref={cityRef} position-y={TABLE_HEIGHT + 0.01}>
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[TABLE_RADIUS - 0.05, 64]} />
        <meshBasicMaterial color={neon(GOLD, 0.35)} toneMapped={false} />
      </mesh>
      <gridHelper args={[TABLE_RADIUS * 2 - 0.2, 16, '#7a5c1e', '#4a3a16']} position-y={0.005} />
      <instancedMesh ref={blocksRef} args={[undefined, undefined, blocks.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color={neon(GOLD, 0.9)} transparent opacity={0.35} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </instancedMesh>
      {/* Maglev loop around the city */}
      <mesh position-y={0.04} rotation-x={Math.PI / 2}>
        <torusGeometry args={[1.7, 0.012, 6, 128]} />
        <meshBasicMaterial color={neon(CYAN, 2)} toneMapped={false} />
      </mesh>
      {BUILDINGS.map((b) => (
        <group key={b.id} position={[b.x, 0, b.z]}>
          <Building building={b} active={activeHotspot === b.id} trainRef={b.id === 'transit' ? trainRef : undefined} />
          <Hotspot
            id={b.id}
            position={[0, b.h + 0.22, 0]}
            active={activeHotspot === b.id}
            color={GOLD}
            size={0.09}
            hitRadius={0.35}
            onHotspot={onHotspot}
            reducedMotion={reducedMotion}
            title={t(`hotspots.civilization.${b.id}.title`)}
            lang={lang}
            dir={dir}
            labelHeight={0.1}
          />
        </group>
      ))}
    </group>
  )
}

/** Hall 06 room: a city plaza at dusk, skyline all around, the holographic city in the centre. */
export function CivilizationHallRoom({ layout, reducedMotion, lowPower, activeHotspot, onHotspot, t, lang, dir }) {
  const floorRef = useRef(null)
  const floorUniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  useShaderTime(floorRef, reducedMotion)
  const R = layout.roomRadius

  return (
    <group>
      <mesh>
        <sphereGeometry args={[90, 32, 16]} />
        <shaderMaterial vertexShader={skyVertex} fragmentShader={skyFragment} side={BackSide} depthWrite={false} />
      </mesh>
      <Stars radius={70} depth={20} count={lowPower ? 600 : 1500} factor={3} fade speed={0} />
      <Skyline layout={layout} lowPower={lowPower} />
      {/* Ground of the city beyond the plaza */}
      <mesh position-y={-0.02} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[80, 48]} />
        <meshBasicMaterial color="#0b0912" />
      </mesh>

      <mesh ref={floorRef} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[R + 0.3, 96]} />
        <shaderMaterial vertexShader={floorVertex} fragmentShader={floorFragment} uniforms={floorUniforms} toneMapped={false} />
      </mesh>

      {/* Balustrade with a gold rail */}
      <mesh position-y={BALUSTRADE / 2}>
        <cylinderGeometry args={[R, R, BALUSTRADE, 96, 1, true]} />
        <meshStandardMaterial color="#2a2433" roughness={0.5} metalness={0.5} side={DoubleSide} />
      </mesh>
      <mesh position-y={BALUSTRADE} rotation-x={Math.PI / 2}>
        <torusGeometry args={[R - 0.02, 0.06, 8, 180]} />
        <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.6} metalness={1} roughness={0.25} />
      </mesh>
      <Lamps layout={layout} />

      {/* Table of the holographic city */}
      <mesh position-y={TABLE_HEIGHT / 2}>
        <cylinderGeometry args={[TABLE_RADIUS, TABLE_RADIUS + 0.15, TABLE_HEIGHT, 64]} />
        <meshStandardMaterial color="#1d1826" roughness={0.35} metalness={0.7} />
      </mesh>
      <mesh position-y={TABLE_HEIGHT} rotation-x={Math.PI / 2}>
        <torusGeometry args={[TABLE_RADIUS, 0.03, 8, 128]} />
        <meshBasicMaterial color={neon(GOLD, 2.4)} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 3.5, 0]} color="#ffd58a" intensity={12} distance={9} decay={1.5} />

      <HoloCity activeHotspot={activeHotspot} onHotspot={onHotspot} reducedMotion={reducedMotion} t={t} lang={lang} dir={dir} />

      <Sparkles count={lowPower ? 20 : 50} scale={[R * 1.6, 4, R * 1.6]} position={[0, 2.5, 0]} size={1.6} speed={reducedMotion ? 0 : 0.2} color={neon('#fde68a', 1.6)} opacity={0.5} />
    </group>
  )
}
