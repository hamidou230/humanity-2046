import { createHallLayout } from '../createHallLayout'

/** Hall 03 — Green Planet ("biodome"): the interactive planet in the centre. */
export const LAYOUT = createHallLayout('green', { roomRadius: 13, centerRadius: 1.7, exhibitRadius: 7 })

export const GLOBE_Y = 2.55
export const GLOBE_RADIUS = 1.25

/** Ecological solutions on the planet (latitude, longitude in degrees). */
export const SOLUTIONS = [
  { id: 'solar', lat: 23, lon: 10 }, // Sahara
  { id: 'wind', lat: 56, lon: 3 }, // North Sea
  { id: 'forest', lat: -5, lon: -62 }, // Amazon
  { id: 'ocean', lat: 32, lon: -140 }, // North Pacific gyre
  { id: 'mobility', lat: 35, lon: 139 }, // Tokyo
]
