import { createHallLayout } from '../createHallLayout'

/** Hall 04 — Medical Revolution ("holographic clinic"): the human body in the centre. */
export const LAYOUT = createHallLayout('medical', { centerRadius: 1.2 })

export const BODY_SCALE = 1.65
/** Clickable points of the body, in the body's own units (1.8 m tall, facing +z). */
export const BODY_POINTS = [
  { id: 'brain', position: [0, 1.74, 0.02] },
  { id: 'eye', position: [0.045, 1.67, 0.11] },
  { id: 'heart', position: [0.05, 1.3, 0.13] },
  { id: 'arm', position: [-0.3, 0.92, 0.07] },
  { id: 'dna', position: [0.55, 1.35, 0] },
]
