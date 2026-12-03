import { AiHallRoom } from './ai/AiHallRoom'
import { LAYOUT as AI_LAYOUT } from './ai/layout'
import { GreenHallRoom } from './green/GreenHallRoom'
import { LAYOUT as GREEN_LAYOUT } from './green/layout'
import { SpaceHallRoom } from './space/SpaceHallRoom'
import { LAYOUT as SPACE_LAYOUT } from './space/layout'

/**
 * Identity of each walkable hall: room + centrepiece, floor plan, colours.
 * The centrepiece's clickable points and view modes are hall data
 * (`hotspots`, `modes` in data/halls.js). Keep in sync with `walkable` there.
 */
export const HALL_CONFIGS = {
  ai: {
    Room: AiHallRoom,
    layout: AI_LAYOUT,
    background: '#050318',
    fog: ['#050318', 14, 40],
    hemisphere: ['#8b5cf6', '#050318', 0.4],
    bloom: 0.9,
  },
  space: {
    Room: SpaceHallRoom,
    layout: SPACE_LAYOUT,
    background: '#02030a',
    fog: ['#02030a', 30, 90],
    hemisphere: ['#7dd3fc', '#02030a', 0.35],
    bloom: 1,
  },
  green: {
    Room: GreenHallRoom,
    layout: GREEN_LAYOUT,
    background: '#0b2a22',
    fog: ['#123528', 16, 48],
    hemisphere: ['#d9f99d', '#0b2a22', 0.55],
    bloom: 0.8,
  },
}
