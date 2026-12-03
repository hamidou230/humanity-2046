import { Canvas } from '@react-three/fiber'
import { FirstPersonRig } from '../core/FirstPersonRig'
import { SceneEffects } from '../core/SceneEffects'
import { HallDoor } from './HallDoor'
import { HoloEarth } from './HoloEarth'
import { LobbyRoom } from './LobbyRoom'
import { TimelineRing } from './TimelineRing'
import { DOORS, LOBBY_BOUNDS } from './layout'
import { ExhibitionSign } from './ExhibitionSign'

const DOOR_POINTS = DOORS.map((door) => ({ x: door.x, z: door.z }))

// Canvas settings are module constants on purpose: new objects on every React
// render make R3F re-apply them (canvas resize = blank frame / flicker).
const CAMERA = { fov: 68, near: 0.1, far: 200 }
const DPR_DESKTOP = [1, 1.75]
const DPR_LOW = [1, 1.25]
// Desktop: antialiasing is done by the post-processing pass (multisampling).
const GL_DESKTOP = { antialias: false, powerPreference: 'high-performance' }
const GL_LOW = { antialias: true, powerPreference: 'high-performance' }
const onCreated = ({ gl }) => gl.setClearColor('#04060d')

/**
 * The walkable Museum Lobby (EF-02). Pure 3D: all UI (panels, buttons) lives
 * in the DOM overlay rendered by LobbyExperience.
 */
export function LobbyScene({
  input,
  spawn,
  t,
  lang,
  dir,
  focusedHallId,
  visitedHalls,
  reducedMotion,
  lowPower,
  mobile,
  onNearChange,
  onEnterDoor,
  onHoverHall,
  onSelectHall,
  onSelectYear,
  onOpenExhibition,
  onHoverExhibition,
  enterTarget,
  onEnterComplete,
}) {
  return (
    <Canvas
      camera={CAMERA}
      dpr={lowPower || mobile ? DPR_LOW : DPR_DESKTOP}
      gl={lowPower ? GL_LOW : GL_DESKTOP}
      onCreated={onCreated}
      aria-hidden="true"
    >
      <fog attach="fog" args={['#04060d', 20, 60]} />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={['#2ee6ff', '#04060d', 0.35]} />

      {/* Phones: no real-time reflections (too costly), everything else on. */}
      <LobbyRoom reducedMotion={reducedMotion} lowPower={lowPower || mobile} />
      <HoloEarth reducedMotion={reducedMotion} lowPower={lowPower || mobile} />
      <TimelineRing onSelectYear={onSelectYear} />
      <ExhibitionSign t={t} lang={lang} dir={dir} reducedMotion={reducedMotion} mobile={mobile} onOpen={onOpenExhibition} onHover={onHoverExhibition} />

      {DOORS.map((door) => (
        <HallDoor
          key={door.hall.id}
          door={door}
          name={t(`halls.${door.hall.id}.name`)}
          lang={lang}
          dir={dir}
          focused={focusedHallId === door.hall.id}
          visited={visitedHalls.includes(door.hall.id)}
          reducedMotion={reducedMotion}
          mobile={mobile}
          onHover={onHoverHall}
          onSelect={onSelectHall}
        />
      ))}

      <FirstPersonRig
        input={input}
        spawn={spawn}
        bounds={LOBBY_BOUNDS}
        points={DOOR_POINTS}
        nearDistance={7}
        onNearChange={(index) => onNearChange(index === null ? null : DOORS[index].hall.id)}
        triggerDistance={1.1}
        onTrigger={(index) => onEnterDoor(DOORS[index].hall.id)}
        focused={Boolean(focusedHallId)}
        reducedMotion={reducedMotion}
        enterTarget={enterTarget}
        onEnterComplete={onEnterComplete}
      />

      <SceneEffects lowPower={lowPower} mobile={mobile} bloomIntensity={0.85} />
    </Canvas>
  )
}
