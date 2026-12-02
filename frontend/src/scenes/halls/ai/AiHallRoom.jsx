import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { AdditiveBlending, BackSide, Object3D } from 'three'
import { neon } from '../../core/neon'
import { NeuralCeiling } from './NeuralCeiling'
import { CORE_RADIUS, EXIT, ROOM_RADIUS, WALL_HEIGHT } from './layout'

const VIOLET = '#8b5cf6'
const STRIPS = 36
const EXIT_ANGLE = Math.atan2(EXIT.x, EXIT.z)

/*
 * Floor: dark glass with printed-circuit traces. Traces are grid segments
 * kept or dropped per cell (hash), with small pads at the junctions and
 * pulses of light running along them.
 */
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
    float cell = 0.9;
    vec2 g = vPos / cell;
    vec2 id = floor(g);
    vec2 f = fract(g);
    float h = hash(id);
    // Horizontal or vertical trace through this cell, or none.
    float trace = 0.0;
    if (h < 0.33) trace = smoothstep(0.035, 0.0, abs(f.y - 0.5));
    else if (h < 0.66) trace = smoothstep(0.035, 0.0, abs(f.x - 0.5));
    float pad = smoothstep(0.09, 0.05, length(f - 0.5)) * step(0.82, hash(id + 7.0));
    // Pulses moving along the traces.
    float along = h < 0.33 ? vPos.x : vPos.y;
    float pulse = pow(0.5 + 0.5 * sin(along * 1.3 - uTime * 2.2 + h * 40.0), 18.0);
    float r = length(vPos);
    float fade = smoothstep(${ROOM_RADIUS.toFixed(1)}, 3.0, r);
    vec3 base = vec3(0.02, 0.016, 0.06);
    vec3 line = vec3(0.45, 0.3, 1.0);
    vec3 color = base + line * (trace * (0.18 + pulse * 1.4) + pad * 0.6) * fade;
    // Soft violet halo around the neural core.
    color += vec3(0.25, 0.12, 0.6) * smoothstep(5.0, ${CORE_RADIUS.toFixed(1)}, r) * 0.35;
    gl_FragColor = vec4(color, 1.0);
  }
`

/** The neural core in the centre: a wireframe mind with a beating heart. */
function NeuralCore({ reducedMotion }) {
  const shell = useRef(null)
  const heart = useRef(null)
  const rings = useRef(null)
  useFrame(({ clock }, delta) => {
    if (reducedMotion) return
    shell.current.rotation.y += delta * 0.15
    shell.current.rotation.x += delta * 0.05
    rings.current.rotation.y -= delta * 0.4
    heart.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 2.2) * 0.06)
  })
  return (
    <group>
      {/* Base */}
      <mesh position-y={0.2}>
        <cylinderGeometry args={[CORE_RADIUS, CORE_RADIUS + 0.15, 0.4, 64]} />
        <meshStandardMaterial color="#120d2e" roughness={0.3} metalness={0.85} />
      </mesh>
      <mesh position-y={0.41} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[CORE_RADIUS - 0.12, CORE_RADIUS - 0.06, 96]} />
        <meshBasicMaterial color={neon(VIOLET, 3)} toneMapped={false} />
      </mesh>
      {/* Light column */}
      <mesh position-y={1.9}>
        <cylinderGeometry args={[0.9, 1.1, 2.9, 48, 1, true]} />
        <meshBasicMaterial color={VIOLET} transparent opacity={0.06} depthWrite={false} blending={AdditiveBlending} side={BackSide} />
      </mesh>

      <group position-y={2.6}>
        <mesh ref={shell}>
          <icosahedronGeometry args={[1.05, 1]} />
          <meshBasicMaterial color={neon(VIOLET, 2.2)} wireframe toneMapped={false} />
        </mesh>
        <mesh ref={heart}>
          <sphereGeometry args={[0.42, 32, 24]} />
          <meshBasicMaterial color={neon('#c4b5fd', 2.6)} toneMapped={false} />
        </mesh>
        <group ref={rings}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation={[Math.PI / 2 + i * 0.5, i * 0.9, 0]}>
              <torusGeometry args={[1.35 + i * 0.12, 0.008, 6, 128]} />
              <meshBasicMaterial color={neon(i === 1 ? '#2ee6ff' : VIOLET, 2)} toneMapped={false} />
            </mesh>
          ))}
        </group>
        <pointLight color={VIOLET} intensity={18} distance={14} decay={1.6} />
      </group>
    </group>
  )
}

/** Hall 01 room: circuit floor, dark walls with light strips, neural-network dome. */
export function AiHallRoom({ reducedMotion, lowPower }) {
  const strips = useRef(null)
  const floor = useRef(null)
  const floorUniforms = useMemo(() => ({ uTime: { value: 0 } }), [])

  const stripAngles = useMemo(() => {
    const angles = []
    for (let i = 0; i < STRIPS; i += 1) {
      const angle = ((i + 0.5) / STRIPS) * Math.PI * 2
      if (Math.abs(Math.atan2(Math.sin(angle - EXIT_ANGLE), Math.cos(angle - EXIT_ANGLE))) > 0.25) angles.push(angle)
    }
    return angles
  }, [])

  useLayoutEffect(() => {
    const dummy = new Object3D()
    stripAngles.forEach((angle, i) => {
      dummy.position.set(Math.sin(angle) * (ROOM_RADIUS - 0.05), WALL_HEIGHT / 2, Math.cos(angle) * (ROOM_RADIUS - 0.05))
      dummy.rotation.set(0, angle, 0)
      dummy.updateMatrix()
      strips.current.setMatrixAt(i, dummy.matrix)
    })
    strips.current.instanceMatrix.needsUpdate = true
  }, [stripAngles])

  useFrame((_, delta) => {
    // R3F copies each uniform into the material: update the material's own uniforms.
    if (!reducedMotion) floor.current.material.uniforms.uTime.value += delta
  })

  return (
    <group>
      {/* Dark sky behind the network */}
      <mesh>
        <sphereGeometry args={[60, 32, 16]} />
        <meshBasicMaterial color="#050318" side={BackSide} />
      </mesh>

      <mesh ref={floor} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[ROOM_RADIUS + 0.2, 96]} />
        <shaderMaterial vertexShader={floorVertex} fragmentShader={floorFragment} uniforms={floorUniforms} toneMapped={false} />
      </mesh>

      {/* Walls */}
      <mesh position-y={WALL_HEIGHT / 2}>
        <cylinderGeometry args={[ROOM_RADIUS, ROOM_RADIUS, WALL_HEIGHT, 96, 1, true]} />
        <meshStandardMaterial color="#120c30" emissive="#0b0722" emissiveIntensity={0.8} roughness={0.7} metalness={0.3} side={BackSide} />
      </mesh>
      <instancedMesh ref={strips} args={[undefined, undefined, stripAngles.length]}>
        <boxGeometry args={[0.04, WALL_HEIGHT * 0.8, 0.04]} />
        <meshBasicMaterial color={neon(VIOLET, 1.4)} toneMapped={false} />
      </instancedMesh>
      <mesh position-y={WALL_HEIGHT} rotation-x={Math.PI / 2}>
        <torusGeometry args={[ROOM_RADIUS - 0.05, 0.05, 8, 160]} />
        <meshBasicMaterial color={neon(VIOLET, 2.2)} toneMapped={false} />
      </mesh>
      <mesh position-y={0.15} rotation-x={Math.PI / 2}>
        <torusGeometry args={[ROOM_RADIUS - 0.1, 0.02, 6, 160]} />
        <meshBasicMaterial color={neon('#2ee6ff', 1.6)} toneMapped={false} />
      </mesh>

      <NeuralCeiling reducedMotion={reducedMotion} />
      <NeuralCore reducedMotion={reducedMotion} />

      <Sparkles
        count={lowPower ? 30 : 70}
        scale={[ROOM_RADIUS * 1.6, 5, ROOM_RADIUS * 1.6]}
        position={[0, 3, 0]}
        size={2}
        speed={reducedMotion ? 0 : 0.2}
        color={neon('#c4b5fd', 1.8)}
        opacity={0.6}
      />
    </group>
  )
}
