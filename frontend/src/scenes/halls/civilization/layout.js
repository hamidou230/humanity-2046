import { createHallLayout } from '../createHallLayout'

/** Hall 06 — Future Civilization ("city plaza"): the holographic city in the centre. */
export const LAYOUT = createHallLayout('civilization', { roomRadius: 13, centerRadius: 2.2, exhibitRadius: 7.4 })

export const TABLE_HEIGHT = 1
export const TABLE_RADIUS = 2.1
/** Featured buildings of the model city (x, z on the table; h: height). */
export const BUILDINGS = [
  { id: 'tower', x: -0.75, z: -0.35, h: 1.25 },
  { id: 'transit', x: 0.85, z: 0.55, h: 0.3 },
  { id: 'school', x: -0.55, z: 0.95, h: 0.4 },
  { id: 'farm', x: 0.8, z: -0.75, h: 0.85 },
  { id: 'energy', x: 0.05, z: -1.3, h: 0.25 },
]
