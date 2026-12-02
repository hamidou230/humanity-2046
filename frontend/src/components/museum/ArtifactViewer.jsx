import { useEffect, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { MODELS } from '../../scenes/artifacts/models'
import { SceneEffects } from '../../scenes/core/SceneEffects'

const CAMERA = { position: [0, 0.4, 4], fov: 40 }
const DPR = [1, 2]
const GL = { antialias: false }
const MIN_DISTANCE = 1.4
const MAX_DISTANCE = 6
const onCreated = ({ gl }) => gl.setClearColor('#070a18')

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

/**
 * Card 3D viewer (EF-08): the object alone, to turn in 3D (drag) and zoom
 * (wheel / pinch, or the card's buttons). Slow auto-rotation until touched.
 */
export default function ArtifactViewer({ model, reducedMotion, mobile, commandsRef }) {
  const controlsRef = useRef(null)
  const Model = MODELS[model]
  return (
    <Canvas camera={CAMERA} dpr={DPR} gl={GL} onCreated={onCreated}>
      <ambientLight intensity={0.7} />
      <pointLight position={[2, 3, 3]} intensity={30} color="#ffffff" />
      <pointLight position={[-3, 1, -2]} intensity={16} color="#8b5cf6" />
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
