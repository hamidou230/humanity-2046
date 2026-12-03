import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars } from '@react-three/drei'
import { HoloGlobe } from '../core/HoloGlobe'
import { NebulaSky } from '../core/NebulaSky'
import { SceneEffects } from '../core/SceneEffects'
import { GATE_RADIUS, PortalGate } from './PortalGate'
import { TimeTunnel } from './TimeTunnel'

// Module constants: new objects on every render make R3F reset the canvas.
const CAMERA = { fov: 55, near: 0.1, far: 400, position: [0, 0, 0] }
const DPR = [1, 1.75]
const GL = { antialias: false, powerPreference: 'high-performance' }
const onCreated = ({ gl }) => gl.setClearColor('#04060d')

const FAR_DISTANCE = 150 // where the Earth waits at the end of the tunnel
const DEG = Math.PI / 180

/** Vertical FOV: 55° on landscape screens, wider on portrait phones (same horizontal view). */
function baseFov(aspect) {
  if (aspect >= 1) return 55
  return Math.min((2 * Math.atan(Math.tan(27.5 * DEG) / aspect)) / DEG, 100)
}

/**
 * Camera (warp FOV, shake, roll) and Earth placement. The Earth lands where
 * the page reserved room for it: `state.frame` = { ndcY, fraction } measured
 * from a DOM placeholder, so the 3D gate and the HTML logo never overlap.
 */
function Rig({ state, reducedMotion, children }) {
  const earth = useRef(null)
  useFrame(({ camera, size, clock }) => {
    const fov = baseFov(size.width / size.height)
    const halfTan = Math.tan((fov / 2) * DEG)

    camera.fov = fov + state.speed * 1.6
    camera.updateProjectionMatrix()
    const shake = reducedMotion ? 0 : Math.max(0, state.speed - 3) * 0.004
    const t = clock.elapsedTime
    camera.position.set(Math.sin(t * 41) * shake, Math.cos(t * 37) * shake, 0)
    camera.rotation.set(0, 0, state.roll)

    const { ndcY, fraction } = state.frame
    const finalDistance = (GATE_RADIUS * 1.12) / (halfTan * fraction)
    const distance = FAR_DISTANCE + (finalDistance - FAR_DISTANCE) * state.approach
    earth.current.position.set(0, distance * halfTan * ndcY * state.lift, -distance)
  })
  return <group ref={earth}>{children}</group>
}

function ReadySignal({ onReady }) {
  const sent = useRef(false)
  useFrame(() => {
    if (sent.current) return
    sent.current = true
    onReady()
  })
  return null
}

/** 3D Time Portal: nebula, time tunnel, then the Earth inside its gate. */
export default function PortalScene({ state, reducedMotion, lowPower, mobile, onReady }) {
  return (
    <Canvas camera={CAMERA} dpr={DPR} gl={GL} onCreated={onCreated} aria-hidden="true">
      <NebulaSky reducedMotion={reducedMotion} />
      <Stars radius={100} depth={60} count={lowPower ? 2000 : 5000} factor={4} fade speed={reducedMotion ? 0 : 0.6} />
      <TimeTunnel state={state} />
      <Rig state={state} reducedMotion={reducedMotion}>
        <HoloGlobe reducedMotion={reducedMotion} lowPower={lowPower || mobile} orbits={false} />
        <PortalGate state={state} reducedMotion={reducedMotion} />
      </Rig>
      <SceneEffects lowPower={lowPower} mobile={mobile} bloomIntensity={1.2} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  )
}
