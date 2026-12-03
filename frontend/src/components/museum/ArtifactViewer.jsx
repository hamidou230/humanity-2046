import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { MODELS } from '../../scenes/artifacts/models'
import { AdditiveBlending, Color, DoubleSide, ShaderMaterial } from 'three'
import { neon } from '../../scenes/core/neon'
import { SceneEffects } from '../../scenes/core/SceneEffects'

const CAMERA = { position: [0, 0.4, 4], fov: 40 }
const DPR = [1, 2]
const GL = { antialias: false }
const MIN_DISTANCE = 1.4
const MAX_DISTANCE = 6
const onCreated = ({ gl }) => gl.setClearColor('#060914')

/** Exposes zoom / reset to the card's buttons through `commandsRef`. */
function Commands({ commandsRef, controlsRef }) {
  const camera = useThree((state) => state.camera)
  useEffect(() => {
    commandsRef.current = {
      zoom(factor) {
        const target = controlsRef.current?.target
        if (!target) return
        const offset = camera.position.clone().sub(target)
        const distance = Math.min(MAX_DISTANCE, Math.max(MIN_DISTANCE, offset.length() * factor))
        camera.position.copy(target).add(offset.setLength(distance))
        controlsRef.current.update()
      },
      reset() {
        controlsRef.current?.reset()
      },
    }
    return () => {
      commandsRef.current = null
    }
  }, [camera, commandsRef, controlsRef])
  return null
}

/** Holographic display stand under the object: glowing rings, a light cone and a floor grid. */
/* Light beam: faint at the base, fading out upward (no `pow`: safe on every GPU). */
const BEAM_VERTEX = `varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const BEAM_FRAGMENT = `uniform vec3 uColor; uniform float uStrength; varying vec2 vUv;
void main() { float f = clamp(1.0 - vUv.y, 0.0, 1.0); gl_FragColor = vec4(uColor * f * f * uStrength, 1.0); }`

function Platform({ accent, reducedMotion }) {
  const ringRef = useRef(null)
  const beamRef = useRef(null)
  const beam = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uColor: { value: new Color(accent) }, uStrength: { value: 0.12 } },
        vertexShader: BEAM_VERTEX,
        fragmentShader: BEAM_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [accent],
  )
  useEffect(() => () => beam.dispose(), [beam])
  useFrame(({ clock }, delta) => {
    if (reducedMotion) return
    ringRef.current.rotation.z += delta * 0.4
    beamRef.current.material.uniforms.uStrength.value = 0.12 + Math.sin(clock.elapsedTime * 1.6) * 0.04
  })
  return (
    <group position-y={-1.05} scale={0.85}>
      <gridHelper args={[8, 32, accent, '#1b2547']} position-y={-0.01} />
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.95, 64]} />
        <meshBasicMaterial color={neon(accent, 0.5)} transparent opacity={0.35} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.005}>
        <ringGeometry args={[0.92, 0.98, 96]} />
        <meshBasicMaterial color={neon(accent, 2.6)} toneMapped={false} />
      </mesh>
      {/* Dashed ring turning slowly */}
      <mesh ref={ringRef} rotation-x={-Math.PI / 2} position-y={0.01}>
        <ringGeometry args={[1.08, 1.12, 48, 1, 0, Math.PI * 1.6]} />
        <meshBasicMaterial color={neon(accent, 1.6)} transparent opacity={0.8} toneMapped={false} side={DoubleSide} />
      </mesh>
      <mesh ref={beamRef} position-y={0.9} material={beam}>
        <cylinderGeometry args={[0.75, 0.95, 1.8, 48, 1, true]} />
      </mesh>
    </group>
  )
}

/**
 * Card 3D viewer (EF-08): the object alone, to turn in 3D (drag) and zoom
 * (wheel / pinch, or the card's buttons). Slow auto-rotation until touched.
 */
export default function ArtifactViewer({ model, accent = '#2ee6ff', reducedMotion, mobile, commandsRef }) {
  const controlsRef = useRef(null)
  const Model = MODELS[model]
  return (
    <Canvas camera={CAMERA} dpr={DPR} gl={GL} onCreated={onCreated}>
      <ambientLight intensity={0.7} />
      <pointLight position={[2, 3, 3]} intensity={30} color="#ffffff" />
      <pointLight position={[-3, 1, -2]} intensity={16} color="#8b5cf6" />
      <Platform accent={accent} reducedMotion={reducedMotion} />
      {Model && <Model animate={!reducedMotion} />}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        minDistance={MIN_DISTANCE}
        maxDistance={MAX_DISTANCE}
        autoRotate={!reducedMotion}
        autoRotateSpeed={1.2}
      />
      <Commands commandsRef={commandsRef} controlsRef={controlsRef} />
      <SceneEffects mobile={mobile} bloomIntensity={0.8} />
    </Canvas>
  )
}
