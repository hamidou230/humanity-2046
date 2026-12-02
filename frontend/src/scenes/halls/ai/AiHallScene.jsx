import { Canvas } from '@react-three/fiber'
import { FirstPersonRig } from '../../core/FirstPersonRig'
import { SceneEffects } from '../../core/SceneEffects'
import { Exhibit } from '../Exhibit'
import { ExitPortal } from '../ExitPortal'
import { AiHallRoom } from './AiHallRoom'
import { BOUNDS, EXHIBITS, EXIT, SPAWN } from './layout'

// Points of interest for the rig: the exhibits, then the exit (last index).
const POINTS = [...EXHIBITS.map((e) => ({ x: e.x, z: e.z })), { x: EXIT.x, z: EXIT.z }]
export const EXIT_INDEX = POINTS.length - 1

// Module constants (see LobbyScene): stable Canvas settings, no resize flicker.
const CAMERA = { fov: 68, near: 0.1, far: 150 }
const DPR_DESKTOP = [1, 1.75]
const DPR_LOW = [1, 1.25]
const GL_DESKTOP = { antialias: false, powerPreference: 'high-performance' }
const GL_LOW = { antialias: true, powerPreference: 'high-performance' }
const onCreated = ({ gl }) => gl.setClearColor('#050318')

/**
 * Hall 01 — Artificial Intelligence, walkable in first person (EF-05).
 * `paused`: stops rendering while an artifact card (with its own 3D viewer) is open.
 */
export function AiHallScene({
  input,
  t,
  lang,
  dir,
  focusedId,
  reducedMotion,
  lowPower,
  mobile,
  paused,
  onNearChange,
  onHover,
  onSelect,
  onExit,
  leaving,
  onLeaveComplete,
}) {
  return (
    <Canvas
      camera={CAMERA}
      dpr={lowPower || mobile ? DPR_LOW : DPR_DESKTOP}
      gl={lowPower ? GL_LOW : GL_DESKTOP}
      onCreated={onCreated}
      frameloop={paused ? 'never' : 'always'}
      aria-hidden="true"
    >
      <fog attach="fog" args={['#050318', 14, 40]} />
      <ambientLight intensity={0.3} />
      <hemisphereLight args={['#8b5cf6', '#050318', 0.4]} />

      <AiHallRoom reducedMotion={reducedMotion} lowPower={lowPower || mobile} />

      {EXHIBITS.map((exhibit) => (
        <Exhibit
          key={exhibit.artifact.id}
          exhibit={exhibit}
          name={t(`artifacts.${exhibit.artifact.id}.name`)}
          fictionLabel={t('content.fiction')}
          lang={lang}
          dir={dir}
          focused={focusedId === exhibit.artifact.id}
          reducedMotion={reducedMotion}
          mobile={mobile}
          onHover={onHover}
          onSelect={onSelect}
        />
      ))}
      <ExitPortal
        exit={EXIT}
        label={t('hall.exitPortal')}
        lang={lang}
        dir={dir}
        focused={focusedId === 'exit'}
        reducedMotion={reducedMotion}
        onSelect={onExit}
      />

      <FirstPersonRig
        input={input}
        spawn={SPAWN}
        bounds={BOUNDS}
        points={POINTS}
        nearDistance={3.2}
        onNearChange={(index) => onNearChange(index === null ? null : index === EXIT_INDEX ? 'exit' : EXHIBITS[index].artifact.id)}
        // Exhibits are obstacles (the visitor can never get this close), so only the exit triggers.
        triggerDistance={0.9}
        onTrigger={(index) => index === EXIT_INDEX && onExit()}
        focused={Boolean(focusedId)}
        reducedMotion={reducedMotion}
        enterTarget={leaving ? { x: EXIT.x, z: EXIT.z + 0.6 } : null}
        onEnterComplete={onLeaveComplete}
      />

      <SceneEffects lowPower={lowPower} mobile={mobile} bloomIntensity={0.9} />
    </Canvas>
  )
}
