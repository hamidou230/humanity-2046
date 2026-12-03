import { useMemo } from 'react'
import { AdditiveBlending, BackSide, Color } from 'three'
import { neon } from '../core/neon'
import { ROOM_RADIUS, WALL_HEIGHT } from './layout'

const DOME_HEIGHT = 9

/*
 * Glass dome: fine gold meridians and parallels, a subtle glassy rim and an
 * open oculus at the top, so the nebula sky is visible through it.
 */
const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`
const fragmentShader = /* glsl */ `
  float sq(float x) { return x * x; }
  uniform vec3 uLine;
  uniform vec3 uGlass;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;

  float line(float coord, float count, float width) {
    float f = abs(fract(coord * count) - 0.5);
    return smoothstep(width, 0.0, 0.5 - f);
  }

  void main() {
    // uv.y: 1 at the apex, 0.5 at the base for an upper hemisphere.
    float h = (vUv.y - 0.5) * 2.0;
    if (h > 0.86) discard; // oculus
    // Fine, sparse lines that fade towards the top: a light frame, not a cage.
    float fade = smoothstep(0.86, 0.2, h);
    float meridians = line(vUv.x, 16.0, 0.012) * fade;
    float parallels = line(h, 3.0, 0.01) * fade;
    float lines = max(meridians, parallels) * 0.45;
    float rim = sq(1.0 - abs(dot(vNormal, vView)));
    float oculus = smoothstep(0.8, 0.86, h);
    vec3 color = uLine * lines + uGlass * rim * 0.25 + uLine * oculus * 1.5;
    gl_FragColor = vec4(color, clamp(lines * 0.7 + rim * 0.12 + oculus, 0.0, 1.0));
  }
`

export function GlassDome() {
  const uniforms = useMemo(() => ({ uLine: { value: neon('#e9b949', 0.9) }, uGlass: { value: new Color('#4fd8ff') } }), [])
  return (
    <mesh position={[0, WALL_HEIGHT, 0]} scale={[1, DOME_HEIGHT / (ROOM_RADIUS + 0.4), 1]}>
      <sphereGeometry args={[ROOM_RADIUS + 0.4, 96, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={BackSide}
        blending={AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  )
}
