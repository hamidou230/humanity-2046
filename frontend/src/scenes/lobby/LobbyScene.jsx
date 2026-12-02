import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr } from '@react-three/drei'
import { FirstPersonRig } from '../core/FirstPersonRig'
import { HallDoor } from './HallDoor'
import { HoloEarth } from './HoloEarth'
import { LobbyRoom } from './LobbyRoom'
import { TimelineRing } from './TimelineRing'
import { DOORS, LOBBY_BOUNDS } from './layout'

const DOOR_POINTS = DOORS.map((door) => ({ x: door.x, z: door.z }))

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
  onNearChange,
  onEnterDoor,
  onHoverHall,
  onSelectHall,
  onSelectYear,
}) {
  return (
    <Canvas
      camera={{ fov: 70, near: 0.1, far: 200, position: [spawn.x, 1.7, spawn.z] }}
      dpr={lowPower ? [1, 1.25] : [1, 1.75]}
      gl={{ antialias: !lowPower, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => gl.setClearColor('#04060d')}
      aria-hidden="true"
    >
      <fog attach="fog" args={['#04060d', 14, 46]} />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={['#2ee6ff', '#04060d', 0.35]} />
      <AdaptiveDpr pixelated={false} />

      <LobbyRoom reducedMotion={reducedMotion} lowPower={lowPower} />
      <HoloEarth reducedMotion={reducedMotion} />
      <TimelineRing onSelectYear={onSelectYear} />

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
      />
    </Canvas>
  )
}
