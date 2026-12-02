import { artifactsOf } from '../../../data/artifacts'

/**
 * Hall 01 — Artificial Intelligence ("digital brain"). A round room: the
 * neural core in the centre, the four exhibits around it in chronological
 * order (left → right as you enter), the exit portal behind the visitor.
 * Angles: position = (sin θ · r, cos θ · r); θ = 0 is the entrance side.
 */
export const ROOM_RADIUS = 12
export const WALL_HEIGHT = 6.5
export const CORE_RADIUS = 1.4
export const PEDESTAL_RADIUS = 0.75
const EXHIBIT_RADIUS = 6.6
const EXHIBIT_ANGLES = [300, 220, 140, 60] // degrees
const DEG = Math.PI / 180

export const EXHIBITS = artifactsOf('ai').map((artifact, i) => {
  const angle = EXHIBIT_ANGLES[i] * DEG
  return {
    artifact,
    x: Math.sin(angle) * EXHIBIT_RADIUS,
    z: Math.cos(angle) * EXHIBIT_RADIUS,
    rotationY: angle + Math.PI, // faces the centre
  }
})

export const EXIT = { x: 0, z: ROOM_RADIUS - 0.7, rotationY: Math.PI }

export const BOUNDS = {
  radius: ROOM_RADIUS - 0.4,
  obstacles: [
    { x: 0, z: 0, radius: CORE_RADIUS + 0.3 },
    ...EXHIBITS.map((e) => ({ x: e.x, z: e.z, radius: PEDESTAL_RADIUS })),
  ],
}

export const SPAWN = { x: 0, z: 8, yaw: 0 }
