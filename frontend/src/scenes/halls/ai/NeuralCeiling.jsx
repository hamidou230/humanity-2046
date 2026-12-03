import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending } from 'three'
import { ROOM_RADIUS, WALL_HEIGHT } from './layout'

const NODES = 150
const LINKS_PER_NODE = 3
const DOME_HEIGHT = 5

/*
 * Edges: each segment carries aT (0 at one end, 1 at the other) and a random
 * seed, so a pulse of light can travel along it in the shader.
 */
const edgeVertex = /* glsl */ `
  attribute float aT;
  attribute float aSeed;
  varying float vT;
  varying float vSeed;
  void main() {
    vT = aT;
    vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const edgeFragment = /* glsl */ `
  float sq(float x) { return x * x; }
  uniform float uTime;
  varying float vT;
  varying float vSeed;
  void main() {
    float head = fract(uTime * (0.18 + vSeed * 0.25) + vSeed * 7.0);
    float pulse = exp(-sq((vT - head) * 9.0)) * step(0.55, fract(vSeed * 13.0));
    vec3 base = vec3(0.35, 0.22, 0.8) * 0.35;
    vec3 color = base + vec3(0.4, 1.4, 2.0) * pulse * 1.6;
    gl_FragColor = vec4(color, 0.35 + pulse);
  }
`
const nodeVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vGlow;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vGlow = 0.6 + 0.4 * sin(uTime * 1.5 + aSeed * 30.0);
    gl_PointSize = (90.0 + aSeed * 60.0) * uPixelRatio / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`
const nodeFragment = /* glsl */ `
  varying float vGlow;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vec3(0.75, 0.55, 2.2) * vGlow * a, a);
  }
`

function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/**
 * The ceiling of the AI hall: a vast neural network on the dome, nodes
 * linked to their nearest neighbours, with pulses of light travelling
 * along the connections.
 */
export function NeuralCeiling({ reducedMotion }) {
  const edgesRef = useRef(null)
  const nodesRef = useRef(null)
  const pixelRatio = useThree((state) => state.viewport.dpr)

  const { nodePositions, nodeSeeds, edgePositions, edgeT, edgeSeeds } = useMemo(() => {
    const random = seeded(46)
    const nodes = []
    for (let i = 0; i < NODES; i += 1) {
      // Points on the dome (an ellipsoid cap), slightly jittered in depth.
      const u = random()
      const v = random()
      const theta = u * Math.PI * 2
      const phi = Math.acos(1 - v * 0.95) // 0 = top
      const r = (ROOM_RADIUS - 0.6) * (0.9 + random() * 0.1)
      nodes.push([Math.sin(phi) * Math.cos(theta) * r, WALL_HEIGHT + Math.cos(phi) * DOME_HEIGHT * (0.85 + random() * 0.15), Math.sin(phi) * Math.sin(theta) * r])
    }
    const edges = []
    const seen = new Set()
    nodes.forEach((a, i) => {
      const nearest = nodes
        .map((b, j) => ({ j, d: (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 }))
        .filter(({ j }) => j !== i)
        .sort((p, q) => p.d - q.d)
        .slice(0, LINKS_PER_NODE)
      nearest.forEach(({ j }) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`
        if (!seen.has(key)) {
          seen.add(key)
          edges.push([i, j])
        }
      })
    })
    const edgePositions = new Float32Array(edges.length * 6)
    const edgeT = new Float32Array(edges.length * 2)
    const edgeSeeds = new Float32Array(edges.length * 2)
    edges.forEach(([i, j], k) => {
      edgePositions.set([...nodes[i], ...nodes[j]], k * 6)
      edgeT.set([0, 1], k * 2)
      const seed = random()
      edgeSeeds.set([seed, seed], k * 2)
    })
    return {
      nodePositions: new Float32Array(nodes.flat()),
      nodeSeeds: new Float32Array(nodes.map(() => random())),
      edgePositions,
      edgeT,
      edgeSeeds,
    }
  }, [])

  const edgeUniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  const nodeUniforms = useMemo(() => ({ uTime: { value: 0 }, uPixelRatio: { value: 1 } }), [])

  useFrame((_, delta) => {
    // R3F copies each uniform into the material: update the material's own uniforms.
    const edges = edgesRef.current.material.uniforms
    const nodes = nodesRef.current.material.uniforms
    nodes.uPixelRatio.value = pixelRatio
    if (reducedMotion) return
    edges.uTime.value += delta
    nodes.uTime.value += delta
  })

  return (
    <group>
      <lineSegments ref={edgesRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[edgePositions, 3]} />
          <bufferAttribute attach="attributes-aT" args={[edgeT, 1]} />
          <bufferAttribute attach="attributes-aSeed" args={[edgeSeeds, 1]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={edgeVertex}
          fragmentShader={edgeFragment}
          uniforms={edgeUniforms}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </lineSegments>
      <points ref={nodesRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[nodePositions, 3]} />
          <bufferAttribute attach="attributes-aSeed" args={[nodeSeeds, 1]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={nodeVertex}
          fragmentShader={nodeFragment}
          uniforms={nodeUniforms}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  )
}
