import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { AdditiveBlending, BackSide, Color, DoubleSide, ShaderMaterial } from 'three'
import { neon } from '../../core/neon'
import { Hotspot } from '../Hotspot'
import { WallStrips } from '../WallStrips'
import { useFaceVisitor, useShaderTime } from '../shared'
import { BODY_POINTS, BODY_SCALE } from './layout'

const PINK = '#f472b6'
const CYAN = '#67e8f9'
const PANEL_HEIGHT = 2.4

/* Clean-room floor: pale resin with a fine hexagonal grid. */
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
  // Distance to the edge of a hexagonal cell.
  float hexEdge(vec2 p) {
    vec2 r = vec2(1.0, 1.7320508);
    vec2 h = r * 0.5;
    vec2 a = mod(p, r) - h;
    vec2 b = mod(p - h, r) - h;
    vec2 g = dot(a, a) < dot(b, b) ? a : b;
    vec2 q = abs(g);
    return 0.5 - max(dot(q, normalize(r)), q.x);
  }
  void main() {
    float r = length(vPos);
    float edge = smoothstep(0.03, 0.0, hexEdge(vPos * 1.3));
    float pulse = pow(0.5 + 0.5 * sin(r * 1.2 - uTime * 1.6), 14.0);
    vec3 base = mix(vec3(0.3, 0.34, 0.4), vec3(0.2, 0.23, 0.29), smoothstep(2.0, 11.0, r));
    vec3 color = base + vec3(0.9, 0.35, 0.65) * edge * (0.12 + pulse * 0.7);
    color += vec3(0.5, 0.2, 0.4) * smoothstep(2.6, 1.0, r) * 0.3;
    gl_FragColor = vec4(color, 1.0);
  }
`

/* Heart monitor running around the upper wall. */
const ecgVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const ecgFragment = /* glsl */ `
  float sq(float x) { return x * x; }
  uniform float uTime;
  varying vec2 vUv;
  float beat(float x) {
    float p = fract(x);
    float y = 0.0;
    y += 0.08 * exp(-sq((p - 0.2) * 30.0));
    y -= 0.12 * exp(-sq((p - 0.36) * 60.0));
    y += 0.9 * exp(-sq((p - 0.4) * 70.0));
    y -= 0.25 * exp(-sq((p - 0.44) * 60.0));
    y += 0.18 * exp(-sq((p - 0.65) * 18.0));
    return y;
  }
  void main() {
    float x = vUv.x * 14.0;
    float y = (vUv.y - 0.35) * 2.2;
    float d = abs(y - beat(x));
    float line = smoothstep(0.06, 0.0, d);
    // The trace is drawn by a moving "pen", fading behind it.
    float head = fract(uTime * 0.05);
    float behind = fract(head - vUv.x);
    float trail = exp(-behind * 8.0);
    vec3 color = vec3(0.4, 1.6, 1.3) * line * trail + vec3(1.6, 1.6, 1.6) * line * smoothstep(0.004, 0.0, behind);
    gl_FragColor = vec4(color, line * trail);
  }
`

/* Hologram: fresnel rim, moving scan lines, flicker. One material for the whole body. */
const holoVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vY;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec4 mv = viewMatrix * world;
    vY = world.y;
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`
const holoFragment = /* glsl */ `
  float sq(float x) { return x * x; }
  uniform float uTime;
  uniform vec3 uColor;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vY;
  void main() {
    float rim = pow(max(1.0 - abs(dot(vNormal, vView)), 0.0), 1.8);
    float scan = 0.75 + 0.25 * sin(vY * 90.0 - uTime * 6.0);
    float sweep = exp(-sq((vY - mod(uTime * 0.6, 3.6)) * 6.0));
    vec3 color = uColor * (rim * 1.6 + 0.12) * scan + vec3(0.6, 1.2, 1.4) * sweep * 0.8;
    gl_FragColor = vec4(color, rim * 0.75 + 0.1 + sweep * 0.3);
  }
`

function useHologram(color) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: holoVertex,
        fragmentShader: holoFragment,
        uniforms: { uTime: { value: 0 }, uColor: { value: new Color(color) } },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide,
        toneMapped: false,
      }),
    [color],
  )
  useEffect(() => () => material.dispose(), [material])
  return material
}

/** Limbs: [position, rotationZ, radius, length] of a capsule. */
const LIMBS = [
  [[0.24, 1.26, 0], 0.12, 0.045, 0.24], // left upper arm
  [[0.28, 0.98, 0], 0.05, 0.04, 0.22], // left forearm
  [[-0.24, 1.26, 0], -0.12, 0.045, 0.24], // right upper arm
  [[0.1, 0.63, 0], 0.03, 0.07, 0.34], // left thigh
  [[-0.1, 0.63, 0], -0.03, 0.07, 0.34], // right thigh
  [[0.11, 0.23, 0], 0, 0.052, 0.34], // left shin
  [[-0.11, 0.23, 0], 0, 0.052, 0.34], // right shin
]

function DnaHelix({ material, animate }) {
  const helixRef = useRef(null)
  const rungs = useMemo(() => Array.from({ length: 18 }, (_, i) => ({ y: i * 0.05, a: i * 0.55 })), [])
  useFrame((_, delta) => {
    if (animate) helixRef.current.rotation.y += delta * 0.8
  })
  return (
    <group ref={helixRef}>
      {rungs.map(({ y, a }) => (
        <group key={y} position-y={y - 0.42} rotation-y={a}>
          <mesh position-x={0.09}>
            <sphereGeometry args={[0.018, 10, 8]} />
            <meshBasicMaterial color={neon(PINK, 2.4)} toneMapped={false} />
          </mesh>
          <mesh position-x={-0.09}>
            <sphereGeometry args={[0.018, 10, 8]} />
            <meshBasicMaterial color={neon(CYAN, 2.4)} toneMapped={false} />
          </mesh>
          <mesh rotation-z={Math.PI / 2} material={material}>
            <cylinderGeometry args={[0.005, 0.005, 0.18, 4]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/**
 * The holographic human body (§6, Hall 04): a translucent figure with a few
 * organs inside, a bionic arm and a DNA helix beside it. Each clickable
 * point opens the innovations of that part of the body.
 */
function HoloBody({ activeHotspot, onHotspot, reducedMotion, t, lang, dir }) {
  const turnRef = useRef(null)
  const heartRef = useRef(null)
  const brainRef = useRef(null)
  const skin = useHologram(PINK)
  const glow = useHologram(CYAN)

  const active = BODY_POINTS.find((p) => p.id === activeHotspot)
  useFaceVisitor(turnRef, active ? Math.atan2(active.position[0], active.position[2]) : null, { idleSpeed: 0.15, reducedMotion })

  useFrame(({ clock }, delta) => {
    if (reducedMotion) return
    skin.uniforms.uTime.value += delta
    glow.uniforms.uTime.value += delta
    const beat = Math.pow(Math.max(0, Math.sin(clock.elapsedTime * 3.4)), 8)
    heartRef.current.scale.setScalar(1 + beat * 0.25)
    brainRef.current.rotation.y += delta * 0.5
  })

  return (
    <group ref={turnRef} position-y={0.32}>
      <group scale={BODY_SCALE}>
        {/* Head, neck, torso, pelvis */}
        <mesh position-y={1.68} scale={[1, 1.18, 1.05]} material={skin}>
          <sphereGeometry args={[0.105, 32, 24]} />
        </mesh>
        <mesh position-y={1.53} material={skin}>
          <cylinderGeometry args={[0.042, 0.05, 0.1, 16]} />
        </mesh>
        <mesh position-y={1.22} scale={[1.15, 1, 0.62]} material={skin}>
          <capsuleGeometry args={[0.16, 0.34, 8, 24]} />
        </mesh>
        <mesh position-y={0.9} scale={[1.05, 0.62, 0.68]} material={skin}>
          <sphereGeometry args={[0.16, 24, 16]} />
        </mesh>
        {LIMBS.map(([position, rz, radius, length]) => (
          <mesh key={position.join()} position={position} rotation-z={rz} material={skin}>
            <capsuleGeometry args={[radius, length, 6, 16]} />
          </mesh>
        ))}
        <mesh position={[0.3, 0.82, 0]} material={skin}>
          <sphereGeometry args={[0.045, 16, 12]} />
        </mesh>
        {[0.11, -0.11].map((x) => (
          <mesh key={x} position={[x, 0.02, 0.04]} material={skin}>
            <boxGeometry args={[0.08, 0.04, 0.2]} />
          </mesh>
        ))}

        {/* Bionic right forearm and hand: solid, metallic */}
        <group position={[-0.29, 0.97, 0]} rotation-z={-0.05}>
          <mesh>
            <capsuleGeometry args={[0.04, 0.2, 6, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh position-y={0.13} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.042, 0.008, 8, 24]} />
            <meshBasicMaterial color={neon(CYAN, 2.6)} toneMapped={false} />
          </mesh>
          <mesh position-y={-0.16}>
            <boxGeometry args={[0.07, 0.09, 0.035]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.3} />
          </mesh>
        </group>

        {/* Organs */}
        <mesh ref={brainRef} position={[0, 1.71, 0]}>
          <icosahedronGeometry args={[0.07, 1]} />
          <meshBasicMaterial color={neon('#f0abfc', 2)} wireframe toneMapped={false} />
        </mesh>
        <mesh ref={heartRef} position={[0.05, 1.3, 0.04]}>
          <sphereGeometry args={[0.045, 20, 16]} />
          <meshBasicMaterial color={neon('#fb7185', 2.6)} toneMapped={false} />
        </mesh>
        {[0.075, -0.075].map((x) => (
          <mesh key={x} position={[x, 1.25, 0]} scale={[0.7, 1.2, 0.6]} material={glow}>
            <sphereGeometry args={[0.1, 16, 12]} />
          </mesh>
        ))}

        {/* DNA helix beside the body */}
        <group position={[0.55, 1.35, 0]}>
          <DnaHelix material={glow} animate={!reducedMotion} />
        </group>

        {BODY_POINTS.map((point) => (
          <Hotspot
            key={point.id}
            id={point.id}
            position={point.position}
            active={activeHotspot === point.id}
            color={point.id === 'dna' || point.id === 'arm' ? CYAN : PINK}
            size={0.05}
            hitRadius={point.id === 'dna' ? 0.25 : 0.12}
            onHotspot={onHotspot}
            reducedMotion={reducedMotion}
            title={t(`hotspots.medical.${point.id}.title`)}
            lang={lang}
            dir={dir}
            labelHeight={0.075}
            onTop
          />
        ))}
      </group>
    </group>
  )
}

/** Hall 04 room: a holographic clinic — white panels, heart monitor, the human body in the centre. */
export function MedicalHallRoom({ layout, reducedMotion, lowPower, activeHotspot, onHotspot, t, lang, dir }) {
  const floorRef = useRef(null)
  const ecgRef = useRef(null)
  const scannerRef = useRef(null)
  const floorUniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  const ecgUniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  useShaderTime(floorRef, reducedMotion)
  useShaderTime(ecgRef, reducedMotion)
  useFrame(({ clock }) => {
    if (!reducedMotion) scannerRef.current.position.y = 0.4 + (Math.sin(clock.elapsedTime * 0.9) * 0.5 + 0.5) * 3
  })
  const R = layout.roomRadius
  const H = layout.wallHeight

  return (
    <group>
      <mesh ref={floorRef} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[R + 0.2, 96]} />
        <shaderMaterial vertexShader={floorVertex} fragmentShader={floorFragment} uniforms={floorUniforms} toneMapped={false} />
      </mesh>

      {/* White lower panels, dark upper wall, ceiling */}
      <mesh position-y={PANEL_HEIGHT / 2}>
        <cylinderGeometry args={[R, R, PANEL_HEIGHT, 96, 1, true]} />
        <meshStandardMaterial color="#d7e0ea" roughness={0.45} metalness={0.1} emissive="#9fb3c8" emissiveIntensity={0.25} side={BackSide} />
      </mesh>
      <mesh position-y={PANEL_HEIGHT + (H - PANEL_HEIGHT) / 2}>
        <cylinderGeometry args={[R, R, H - PANEL_HEIGHT, 96, 1, true]} />
        <meshStandardMaterial color="#122236" roughness={0.6} metalness={0.3} side={BackSide} />
      </mesh>
      <mesh position-y={H} rotation-x={Math.PI / 2}>
        <circleGeometry args={[R, 96]} />
        <meshStandardMaterial color="#0e1b2b" roughness={0.7} side={DoubleSide} />
      </mesh>
      <mesh position-y={H - 0.05} rotation-x={Math.PI / 2}>
        <torusGeometry args={[R * 0.45, 0.035, 8, 160]} />
        <meshBasicMaterial color={neon('#fbcfe8', 1.05)} toneMapped={false} />
      </mesh>
      <mesh position-y={PANEL_HEIGHT} rotation-x={Math.PI / 2}>
        <torusGeometry args={[R - 0.05, 0.035, 8, 180]} />
        <meshBasicMaterial color={neon(PINK, 2.2)} toneMapped={false} />
      </mesh>
      <WallStrips layout={layout} count={40} width={0.025} height={PANEL_HEIGHT - 0.3} y={PANEL_HEIGHT / 2} color="#aab8c8" inset={0.04} />

      {/* Heart monitor around the upper wall */}
      <mesh ref={ecgRef} position-y={PANEL_HEIGHT + 1.2}>
        <cylinderGeometry args={[R - 0.06, R - 0.06, 1.2, 128, 1, true]} />
        <shaderMaterial vertexShader={ecgVertex} fragmentShader={ecgFragment} uniforms={ecgUniforms} transparent depthWrite={false} blending={AdditiveBlending} side={BackSide} toneMapped={false} />
      </mesh>

      {/* Projector platform and scanning ring */}
      <mesh position-y={0.15}>
        <cylinderGeometry args={[1.05, 1.15, 0.3, 64]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position-y={0.31} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.85, 0.95, 96]} />
        <meshBasicMaterial color={neon(PINK, 2.6)} toneMapped={false} />
      </mesh>
      <mesh position-y={1.95}>
        <cylinderGeometry args={[0.8, 0.9, 3.3, 48, 1, true]} />
        <meshBasicMaterial color={PINK} transparent opacity={0.05} depthWrite={false} blending={AdditiveBlending} side={DoubleSide} />
      </mesh>
      <mesh ref={scannerRef} position-y={1.4} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.85, 0.01, 6, 128]} />
        <meshBasicMaterial color={neon(CYAN, 2.4)} toneMapped={false} />
      </mesh>

      <HoloBody activeHotspot={activeHotspot} onHotspot={onHotspot} reducedMotion={reducedMotion} t={t} lang={lang} dir={dir} />

      <Sparkles count={lowPower ? 20 : 50} scale={[R * 1.5, 4, R * 1.5]} position={[0, 2.5, 0]} size={1.4} speed={reducedMotion ? 0 : 0.15} color={neon('#fbcfe8', 1.6)} opacity={0.5} />
    </group>
  )
}
