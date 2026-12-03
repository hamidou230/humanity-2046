import { Canvas } from '@react-three/fiber'
import { FirstPersonRig } from '../core/FirstPersonRig'
import { SceneEffects } from '../core/SceneEffects'
import { Exhibit } from './Exhibit'
import { ExitPortal } from './ExitPortal'

// Module constants (see LobbyScene): stable Canvas settings, no resize flicker.
const CAMERA = { fov: 68, near: 0.1, far: 200 }
const DPR_DESKTOP = [1, 1.75]
const DPR_LOW = [1, 1.25]
const GL_DESKTOP = { antialias: false, powerPreference: 'high-performance' }
const GL_LOW = { antialias: true, powerPreference: 'high-performance' }

/**
 * Any exhibition hall, walkable in first person (EF-05). The hall's
 * identity comes from its `config` (see halls/registry.js): room and
 * centrepiece (`Room`), floor plan, fog, light and bloom.
 * `paused`: stops rendering while an artifact card (own 3D viewer) is open.
 * `onContextLost`: called if the browser loses the WebGL context.
 */
export function HallScene({
  config,
  input,
  t,
  lang,
  dir,
  focusedId,
  activeHotspot,
  mode,
  reducedMotion,
  lowPower,
  mobile,
  paused,
  onNearChange,
  onHover,
  onSelect,
  onHotspot,
  onExit,
  leaving,
  onLeaveComplete,
  onContextLost,
}) {
  const { Room, layout, background, fog, hemisphere, bloom = 0.9 } = config
  const exitIndex = layout.points.length - 1

  return (
    <Canvas
      camera={CAMERA}
      dpr={lowPower || mobile ? DPR_LOW : DPR_DESKTOP}
      gl={lowPower ? GL_LOW : GL_DESKTOP}
      onCreated={({ gl }) => {
        // The GPU dropped the scene (out of memory on a phone…): let the page fall back to 2D.
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault()
          onContextLost?.()
        })
      }}
      frameloop={paused ? 'never' : 'always'}
      aria-hidden="true"
    >
      <color attach="background" args={[background]} />
      <fog attach="fog" args={fog} />
      <ambientLight intensity={0.3} />
      <hemisphereLight args={hemisphere} />

      <Room
        layout={layout}
        reducedMotion={reducedMotion}
        lowPower={lowPower || mobile}
        activeHotspot={activeHotspot}
        onHotspot={onHotspot}
        mode={mode}
        t={t}
        lang={lang}
        dir={dir}
      />

      {layout.exhibits.map((exhibit) => (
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
        exit={layout.exit}
        label={t('hall.exitPortal')}
        lang={lang}
        dir={dir}
        focused={focusedId === 'exit'}
        reducedMotion={reducedMotion}
        onSelect={onExit}
      />

      <FirstPersonRig
        input={input}
        spawn={layout.spawn}
        bounds={layout.bounds}
        points={layout.points}
        nearDistance={3.2}
        onNearChange={(index) => onNearChange(index === null ? null : layout.points[index].id)}
        // Only the exit triggers (exhibits and centrepiece have `trigger: false`).
        triggerDistance={0.9}
        onTrigger={(index) => index === exitIndex && onExit()}
        focused={Boolean(focusedId)}
        reducedMotion={reducedMotion}
        enterTarget={leaving ? { x: layout.exit.x, z: layout.exit.z + 0.6 } : null}
        onEnterComplete={onLeaveComplete}
      />

      <SceneEffects lowPower={lowPower} mobile={mobile} bloomIntensity={bloom} />
    </Canvas>
  )
}
