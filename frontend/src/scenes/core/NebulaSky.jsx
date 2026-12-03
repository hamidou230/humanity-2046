import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BackSide } from 'three'

/*
 * Procedural nebula sky: night blue base, violet and cyan gas clouds and a
 * faint galactic band. Computed in the shader (3D noise) — no image to load.
 */
const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const fragmentShader = /* glsl */ `
  float sq(float x) { return x * x; }
  uniform float uTime;
  varying vec3 vDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i + vec3(0, 0, 0)), hash(i + vec3(1, 0, 0)), f.x),
                   mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
                   mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);
    vec3 night = vec3(0.016, 0.027, 0.07);
    vec3 deep = vec3(0.04, 0.07, 0.19);
    vec3 violet = vec3(0.36, 0.2, 0.75);
    vec3 cyan = vec3(0.12, 0.6, 0.85);
    vec3 gold = vec3(0.9, 0.7, 0.3);

    vec3 color = mix(night, deep, smoothstep(-0.2, 0.9, d.y));

    float drift = uTime * 0.004;
    float clouds = fbm(d * 2.2 + vec3(drift, 0.0, -drift));
    float wisps = fbm(d * 4.5 + vec3(7.0, 3.0, drift));
    float gas = smoothstep(0.42, 0.85, clouds);
    color += violet * gas * 0.55;
    color += cyan * smoothstep(0.5, 0.9, wisps) * gas * 0.5;

    // Galactic band along a tilted great circle.
    float band = exp(-sq(dot(d, normalize(vec3(0.35, 1.0, 0.25))) * 5.0));
    color += (violet * 0.25 + gold * 0.08) * band * (0.4 + clouds);

    gl_FragColor = vec4(color, 1.0);
  }
`

export function NebulaSky({ reducedMotion, radius = 150 }) {
  const mesh = useRef(null)
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  useFrame((_, delta) => {
    // R3F copies each uniform into the material: always update the material's own uniforms.
    if (!reducedMotion) mesh.current.material.uniforms.uTime.value += delta
  })
  return (
    <mesh ref={mesh} renderOrder={-10}>
      <sphereGeometry args={[radius, 48, 32]} />
      <shaderMaterial vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} side={BackSide} depthWrite={false} />
    </mesh>
  )
}
