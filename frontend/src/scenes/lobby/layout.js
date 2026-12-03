import { HALLS } from '../../data/halls'

/**
 * Geometry of the Museum Lobby: a circular rotunda with the holographic Earth
 * in the centre, the 2006–2046 timeline around it and the six hall doors in
 * the wall. Angles: position = (sin θ · r, cos θ · r); the visitor starts at
 * θ = 0 looking at the centre, Hall 01 at the front-left, then clockwise.
 */
export const ROOM_RADIUS = 16
export const WALL_HEIGHT = 7
export const PEDESTAL_RADIUS = 2.6
export const TIMELINE_RADIUS = 3.6
export const TIMELINE_YEARS = [2006, 2016, 2026, 2036, 2046]

const DOOR_RADIUS = ROOM_RADIUS - 0.25
const DEG = Math.PI / 180

export const DOORS = HALLS.map((hall, index) => {
  const angle = (210 - index * 60) * DEG
  return {
    hall,
    angle,
    x: Math.sin(angle) * DOOR_RADIUS,
    z: Math.cos(angle) * DOOR_RADIUS,
    // A plane faces +Z by default; rotate it so it faces the centre.
    rotationY: angle + Math.PI,
  }
})

/**
 * Sign of the temporary exhibition (§6.1): front-left of the start point,
 * turned towards it, so it is seen on arrival (on wide screens).
 */
export const EXHIBITION_SIGN = { x: -5.6, z: 2.2, rotationY: Math.atan2(5.6, 8.8) }

export const LOBBY_BOUNDS = {
  radius: ROOM_RADIUS - 0.4,
  obstacles: [
    { x: 0, z: 0, radius: TIMELINE_RADIUS + 0.3 },
    { x: EXHIBITION_SIGN.x, z: EXHIBITION_SIGN.z, radius: 0.7 },
  ],
}

export const DEFAULT_SPAWN = { x: 0, z: 11, yaw: 0 }

/** Spawn point in front of a door, looking towards the centre (used when leaving a hall). */
export function spawnInFrontOf(hallId) {
  const door = DOORS.find((d) => d.hall.id === hallId)
  if (!door) return DEFAULT_SPAWN
  const r = ROOM_RADIUS - 5 // leaves room for the arrival glide behind the visitor
  return { x: Math.sin(door.angle) * r, z: Math.cos(door.angle) * r, yaw: door.angle }
}
