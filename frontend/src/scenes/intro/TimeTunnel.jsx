import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BackSide } from 'three'

export const TUNNEL_LENGTH = 220
const TUNNEL_RADIUS = 4.5

/*
 * Time tunnel: an open cylinder around the camera axis, seen from inside.
 * The pattern is computed from the real distance to the camera (view-space
 * depth), so it does not depend on the cylinder's UV orientation. It scrolls
 * towards the camera with `uOffset` (accumulated from the speed, so changing
 * the speed never makes the pattern jump).
 */
const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying float vDist;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`
const fragmentShader = /* glsl */ `
  uniform float uOffset;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vDist;

  void main() {
    float along = vDist + uOffset;

    // Two spiral bands winding around the tunnel.
    float spiral = fract(vUv.x * 3.0 + along * 0.06);
    float bands = smoothstep(0.0, 0.06, spiral) * (1.0 - smoothstep(0.06, 0.2, spiral));
    float spiral2 = fract(vUv.x * 3.0 - along * 0.04 + 0.5);
    float bands2 = smoothstep(0.0, 0.04, spiral2) * (1.0 - smoothstep(0.04, 0.11, spiral2));

    // Thin rings of light, like years flying past.
    float ring = fract(along * 0.16);
    float rings = smoothstep(0.0, 0.03, ring) * (1.0 - smoothstep(0.03, 0.09, ring));

    // Fine streaks along the tunnel.
    float streaks = pow(0.5 + 0.5 * sin(vUv.x * 6.2832 * 40.0), 30.0) * (0.5 + 0.5 * sin(along * 0.3));

    vec3 gold = vec3(1.6, 1.15, 0.45);
    vec3 cyan = vec3(0.35, 1.6, 2.0);
    vec3 violet = vec3(0.9, 0.5, 2.0);
    vec3 color = gold * bands * 0.8 + cyan * bands2 + mix(cyan, violet, abs(vUv.x - 0.5) * 2.0) * rings + vec3(0.6, 0.9, 1.4) * streaks * 0.5;

    // Fade right next to the camera and into the distance (light at the end).
    float fade = smoothstep(1.5, 9.0, vDist) * (1.0 - smoothstep(40.0, 150.0, vDist));
    float alpha = clamp(max(max(bands, bands2), max(rings, streaks)), 0.0, 1.0) * fade * uOpacity;
    gl_FragColor = vec4(color * alpha, alpha);
  }
`

/** `state` is the shared intro state ({ speed, tunnel }) driven by GSAP. */
export function TimeTunnel({ state }) {
  const mesh = useRef(null)
  const uniforms = useMemo(() => ({ uOffset: { value: 0 }, uOpacity: { value: 0 } }), [])

  useFrame((_, delta) => {
    mesh.current.visible = state.tunnel > 0.001
    // R3F copies each uniform into the material: always update the material's own uniforms.
    const u = mesh.current.material.uniforms
    u.uOffset.value += state.speed * delta * 6
    u.uOpacity.value = state.tunnel
  })

  return (
    <mesh ref={mesh} position={[0, 0, 5 - TUNNEL_LENGTH / 2]} rotation-x={Math.PI / 2} visible={false} frustumCulled={false}>
      <cylinderGeometry args={[TUNNEL_RADIUS, TUNNEL_RADIUS, TUNNEL_LENGTH, 96, 40, true]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        side={BackSide}
        toneMapped={false}
      />
    </mesh>
  )
}
