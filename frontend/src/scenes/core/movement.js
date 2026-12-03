/**
 * First-person movement maths, kept free of React/Three so it can be unit-tested.
 *
 * Conventions (Three.js camera, rotation order YXZ):
 *  - yaw = 0 looks towards -Z; increasing yaw turns LEFT.
 *  - forward vector = (-sin yaw, -cos yaw), right vector = (cos yaw, -sin yaw).
 *  - The world is described on the XZ plane; height is handled by the camera rig.
 */

export const PLAYER_RADIUS = 0.35

/** Direction the player looks at, on the floor plane. */
export function forwardVector(yaw) {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) }
}

/**
 * Converts input (forward/strafe in [-1, 1]) into a world displacement.
 * Diagonals are normalised so they are not faster than straight lines.
 */
export function displacement(yaw, forward, strafe, distance) {
  let fx = forward
  let sx = strafe
  const length = Math.hypot(fx, sx)
  if (length === 0) return { x: 0, z: 0 }
  if (length > 1) {
    fx /= length
    sx /= length
  }
  const sin = Math.sin(yaw)
  const cos = Math.cos(yaw)
  return {
    x: (-sin * fx + cos * sx) * distance,
    z: (-cos * fx - sin * sx) * distance,
  }
}

/**
 * Keeps the player inside the walkable area.
 * - `bounds.radius`: circular room, the player stays inside it.
 * - `bounds.rect`: rectangular room { minX, maxX, minZ, maxZ }.
 * - `obstacles`: circles { x, z, radius } the player cannot enter
 *   (pedestals, display cases…).
 */
export function resolveCollisions(position, { radius, rect, obstacles = [] }) {
  let { x, z } = position

  for (const obstacle of obstacles) {
    const dx = x - obstacle.x
    const dz = z - obstacle.z
    const distance = Math.hypot(dx, dz)
    const minimum = obstacle.radius + PLAYER_RADIUS
    if (distance < minimum) {
      // Push out along the line from the obstacle centre (or along +Z if exactly on it).
      const nx = distance === 0 ? 0 : dx / distance
      const nz = distance === 0 ? 1 : dz / distance
      x = obstacle.x + nx * minimum
      z = obstacle.z + nz * minimum
    }
  }

  if (radius) {
    const limit = radius - PLAYER_RADIUS
    const distance = Math.hypot(x, z)
    if (distance > limit) {
      x = (x / distance) * limit
      z = (z / distance) * limit
    }
  }

  if (rect) {
    x = Math.min(rect.maxX - PLAYER_RADIUS, Math.max(rect.minX + PLAYER_RADIUS, x))
    z = Math.min(rect.maxZ - PLAYER_RADIUS, Math.max(rect.minZ + PLAYER_RADIUS, z))
  }

  return { x, z }
}

/**
 * Index and distance of the closest point of interest, or null if none is
 * within `maxDistance`. A point may have a `radius` (a large object): the
 * distance is then measured to its edge.
 */
export function nearestPoint(position, points, maxDistance) {
  let best = null
  points.forEach((point, index) => {
    const distance = Math.max(0, Math.hypot(position.x - point.x, position.z - point.z) - (point.radius ?? 0))
    if (distance <= maxDistance && (!best || distance < best.distance)) best = { index, distance }
  })
  return best
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}
