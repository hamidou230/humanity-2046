import { createHallLayout } from '../createHallLayout'

/** Hall 02 — Space Exploration ("observation deck"): the solar system in the centre. */
export const LAYOUT = createHallLayout('space', { roomRadius: 13, centerRadius: 3.9, exhibitRadius: 7.9 })

/** The orrery: planets (not to scale), in order from the Sun. */
export const ORRERY_Y = 2
export const SUN_RADIUS = 0.55
export const PLANETS = [
  { id: 'mercury', radius: 0.09, orbit: 0.95, color: '#b9aea2', speed: 1.6, start: 0.4 },
  { id: 'venus', radius: 0.14, orbit: 1.3, color: '#e9c88e', speed: 1.2, start: 2.1 },
  { id: 'earth', radius: 0.15, orbit: 1.7, color: '#3b82f6', speed: 1, start: 4.4, emissive: '#123a8a' },
  { id: 'mars', radius: 0.11, orbit: 2.05, color: '#c8532f', speed: 0.8, start: 1.2 },
  { id: 'jupiter', radius: 0.32, orbit: 2.6, color: '#d8a97c', speed: 0.45, start: 3.3, bands: ['#e7c9a3', '#b57d55', '#f0dcc0', '#a8693f'] },
  { id: 'saturn', radius: 0.26, orbit: 3.15, color: '#e4d09c', speed: 0.35, start: 5.5, bands: ['#efe0b5', '#cfb27a', '#f4e8c8'], ring: true },
  { id: 'uranus', radius: 0.19, orbit: 3.55, color: '#93e4ea', speed: 0.25, start: 0.9, tilt: 1.7 },
  { id: 'neptune', radius: 0.18, orbit: 3.9, color: '#4071e3', speed: 0.2, start: 2.8 },
]
