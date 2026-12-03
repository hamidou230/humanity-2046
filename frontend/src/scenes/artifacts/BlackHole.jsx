import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import { AdditiveBlending, DoubleSide } from 'three'
import { neon } from '../core/neon'

const HOLE = 0.32

/* Accretion disc: hot gas swirling around the hole, white-hot inside, orange outside. */
const vertexShader = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const fragmentShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vPos;
  void main() {
    float r = length(vPos);
    float a = atan(vPos.y, vPos.x);
    float t = clamp((r - 0.4) / 0.55, 0.0, 1.0);
    float swirl = 0.6 + 0.4 * sin(a * 3.0 + r * 18.0 - uTime * 2.5);
    vec3 hot = mix(vec3(3.0, 2.4, 1.6), vec3(2.2, 0.7, 0.12), t);
    float alpha = (1.0 - t) * swirl * smoothstep(0.38, 0.45, r);
    gl_FragColor = vec4(hot * alpha, alpha);
  }
`

/**
 * M87* (2019): the shadow of a black hole inside its glowing ring, as in the
 * Event Horizon Telescope image, with its accretion disc around it.
 */
export function BlackHole({ animate = true }) {
  const disc = useRef(null)
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  useFrame((_, delta) => {
    // R3F copies each uniform into the material: update the material's own uniforms.
    if (animate) disc.current.material.uniforms.uTime.value += delta
  })
  return (
    <group>
      <mesh>
        <sphereGeometry args={[HOLE, 48, 32]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      <mesh ref={disc} rotation-x={-1.25}>
        <ringGeometry args={[0.4, 0.95, 96, 4]} />
        <shaderMaterial vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} transparent depthWrite={false} blending={AdditiveBlending} side={DoubleSide} toneMapped={false} />
      </mesh>
      {/* Photon ring: the bright ring of the EHT image, always facing us */}
      <Billboard>
        <mesh>
          <ringGeometry args={[HOLE * 1.05, HOLE * 1.4, 96]} />
          <meshBasicMaterial color={neon('#ff9a3c', 2.6)} transparent opacity={0.85} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
        </mesh>
        <mesh position-z={-0.01}>
          <ringGeometry args={[HOLE * 1.4, HOLE * 2.1, 96]} />
          <meshBasicMaterial color={neon('#ff6a1a', 1.2)} transparent opacity={0.25} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
        </mesh>
      </Billboard>
    </group>
  )
}
