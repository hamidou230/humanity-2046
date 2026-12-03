import { createHallLayout } from '../createHallLayout'

const DEG = Math.PI / 180
const ARM_RADIUS = 10.4
/** Industrial arms working along the wall, between the exhibits. */
export const ARMS = [180, 100, 260].map((deg) => ({ x: Math.sin(deg * DEG) * ARM_RADIUS, z: Math.cos(deg * DEG) * ARM_RADIUS, angle: deg * DEG }))

/** Hall 05 — Robotics & Automation ("assembly hall"): the demonstration robot in the centre. */
export const LAYOUT = createHallLayout('robotics', {
  centerRadius: 1.6,
  obstacles: ARMS.map((arm) => ({ x: arm.x, z: arm.z, radius: 1.1 })),
})

/** Clickable points of the robot, in its own units (3.4 m tall, facing +z). */
export const ROBOT_POINTS = [
  { id: 'head', position: [0, 3.08, 0.3] },
  { id: 'arm', position: [-0.78, 2.3, 0.12] },
  { id: 'hand', position: [0.86, 1.32, 0.2] },
  { id: 'core', position: [0, 2.25, 0.36] },
  { id: 'legs', position: [0.26, 0.95, 0.24] },
]
