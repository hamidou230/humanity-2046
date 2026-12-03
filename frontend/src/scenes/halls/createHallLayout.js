import { artifactsOf } from '../../data/artifacts'

const DEG = Math.PI / 180

/**
 * Shared floor plan of the exhibition halls: a round room with an
 * interactive centrepiece, the four exhibits around it in chronological
 * order (left → right as you enter), the exit portal behind the visitor.
 * Angles: position = (sin θ · r, cos θ · r); θ = 0 is the entrance side.
 *
 * Points of interest (for the first-person rig), in this order:
 * the exhibits, the centrepiece ('center'), the exit ('exit').
 * `obstacles`: extra round obstacles {x, z, radius} (decor on the floor).
 */
export function createHallLayout(hallId, { roomRadius = 12, wallHeight = 6.5, centerRadius = 1.4, exhibitRadius = 6.6, angles = [300, 220, 140, 60], obstacles = [] } = {}) {
  const exhibits = artifactsOf(hallId).map((artifact, i) => {
    const angle = angles[i] * DEG
    return {
      artifact,
      x: Math.sin(angle) * exhibitRadius,
      z: Math.cos(angle) * exhibitRadius,
      rotationY: angle + Math.PI, // faces the centre
    }
  })
  const exit = { x: 0, z: roomRadius - 0.7, rotationY: Math.PI }
  const points = [
    ...exhibits.map((e) => ({ x: e.x, z: e.z, id: e.artifact.id, trigger: false })),
    { x: 0, z: 0, id: 'center', radius: centerRadius + 0.3, trigger: false },
    { x: exit.x, z: exit.z, id: 'exit' },
  ]
  return {
    roomRadius,
    wallHeight,
    centerRadius,
    exhibitRadius,
    exhibits,
    exit,
    points,
    exitAngle: Math.atan2(exit.x, exit.z),
    bounds: {
      radius: roomRadius - 0.4,
      obstacles: [{ x: 0, z: 0, radius: centerRadius + 0.3 }, ...exhibits.map((e) => ({ x: e.x, z: e.z, radius: 0.75 })), ...obstacles],
    },
    spawn: { x: 0, z: 8, yaw: 0 },
  }
}
