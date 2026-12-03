import { createHallLayout } from '../createHallLayout'

/** Hall 01 — Artificial Intelligence ("digital brain"): the neural core in the centre. */
export const LAYOUT = createHallLayout('ai', { centerRadius: 1.4 })
export const ROOM_RADIUS = LAYOUT.roomRadius
export const WALL_HEIGHT = LAYOUT.wallHeight
export const CORE_RADIUS = LAYOUT.centerRadius
export const EXIT = LAYOUT.exit
