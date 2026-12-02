import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Object3D } from 'three'
import { neon } from '../core/neon'

export const GATE_RADIUS = 3.4
const TICKS = 72

/* Soft radial burst of light behind the globe when the gate opens. */
const burstVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const burstFragment = /* glsl */ `
  uniform float uIntensity;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv - 0.5;
    float d = length(p) * 2.0;
    float angle = atan(p.y, p.x);
    float rays = pow(0.5 + 0.5 * sin(angle * 18.0 + uTime * 0.4), 6.0) * smoothstep(1.0, 0.35, d);
    float core = exp(-d * 4.0);
    vec3 color = vec3(0.45, 0.9, 1.4) * core * 1.4 + vec3(1.3, 0.95, 0.45) * rays * 0.35 + vec3(0.5, 0.3, 1.1) * smoothstep(1.0, 0.0, d) * 0.25;
    float alpha = clamp(core + rays * 0.4 + smoothstep(1.0, 0.0, d) * 0.2, 0.0, 1.0) * uIntensity;
    gl_FragColor = vec4(color * uIntensity, alpha);
  }
`

/**
 * The time gate around the globe: a gold ring with tick marks (a clock of
 * the years), two counter-rotating energy arcs and a burst of light.
 * `state.gate` (0 → 1) opens it.
 */
export function PortalGate({ state, reducedMotion }) {
  const group = useRef(null)
  const arcA = useRef(null)
  const arcB = useRef(null)
  const ticks = useRef(null)
  const burst = useRef(null)
  const burstUniforms = useMemo(() => ({ uIntensity: { value: 0 }, uTime: { value: 0 } }), [])

  useLayoutEffect(() => {
    const dummy = new Object3D()
    for (let i = 0; i < TICKS; i += 1) {
      const angle = (i / TICKS) * Math.PI * 2
      const r = GATE_RADIUS + 0.16
      dummy.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0)
      dummy.rotation.set(0, 0, angle)
      dummy.scale.set(i % 6 === 0 ? 2.2 : 1, 1, 1)
      dummy.updateMatrix()
      ticks.current.setMatrixAt(i, dummy.matrix)
    }
    ticks.current.instanceMatrix.needsUpdate = true
  }, [])

  useFrame((_, delta) => {
    const open = state.gate
    group.current.visible = open > 0.001
    group.current.scale.setScalar(0.2 + open * 0.8)
    group.current.rotation.z = (1 - open) * -1.6
    // R3F copies each uniform into the material: always update the material's own uniforms.
    const u = burst.current.material.uniforms
    u.uIntensity.value = open
    if (!reducedMotion) {
      u.uTime.value += delta
      arcA.current.rotation.z += delta * 0.5
      arcB.current.rotation.z -= delta * 0.32
      ticks.current.rotation.z += delta * 0.04
    }
  })

  return (
    <group ref={group} visible={false}>
      <mesh ref={burst} position-z={-2.5}>
        <planeGeometry args={[GATE_RADIUS * 3, GATE_RADIUS * 3]} />
        <shaderMaterial
          vertexShader={burstVertex}
          fragmentShader={burstFragment}
          uniforms={burstUniforms}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* Gold ring + tick marks */}
      <mesh>
        <torusGeometry args={[GATE_RADIUS, 0.035, 8, 192]} />
        <meshBasicMaterial color={neon('#e9b949', 2.2)} toneMapped={false} />
      </mesh>
      <instancedMesh ref={ticks} args={[undefined, undefined, TICKS]}>
        <boxGeometry args={[0.16, 0.025, 0.02]} />
        <meshBasicMaterial color={neon('#e9b949', 1.6)} toneMapped={false} />
      </instancedMesh>

      {/* Energy arcs */}
      <mesh ref={arcA}>
        <torusGeometry args={[GATE_RADIUS - 0.3, 0.025, 6, 128, Math.PI * 1.2]} />
        <meshBasicMaterial color={neon('#2ee6ff', 2.6)} toneMapped={false} />
      </mesh>
      <mesh ref={arcB} rotation-z={Math.PI}>
        <torusGeometry args={[GATE_RADIUS - 0.42, 0.018, 6, 128, Math.PI * 0.8]} />
        <meshBasicMaterial color={neon('#8b5cf6', 2.8)} toneMapped={false} />
      </mesh>
    </group>
  )
}
