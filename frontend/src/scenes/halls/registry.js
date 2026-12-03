import { AiHallRoom } from './ai/AiHallRoom'
import { LAYOUT as AI_LAYOUT } from './ai/layout'
import { CivilizationHallRoom } from './civilization/CivilizationHallRoom'
import { LAYOUT as CIVILIZATION_LAYOUT } from './civilization/layout'
import { GreenHallRoom } from './green/GreenHallRoom'
import { LAYOUT as GREEN_LAYOUT } from './green/layout'
import { MedicalHallRoom } from './medical/MedicalHallRoom'
import { LAYOUT as MEDICAL_LAYOUT } from './medical/layout'
import { RoboticsHallRoom } from './robotics/RoboticsHallRoom'
import { LAYOUT as ROBOTICS_LAYOUT } from './robotics/layout'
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
  medical: {
    Room: MedicalHallRoom,
    layout: MEDICAL_LAYOUT,
    background: '#0b1826',
    fog: ['#0f1f2e', 16, 45],
    hemisphere: ['#e0f2fe', '#0b1826', 0.8],
    bloom: 0.85,
  },
  robotics: {
    Room: RoboticsHallRoom,
    layout: ROBOTICS_LAYOUT,
    background: '#0f0a06',
    fog: ['#140d07', 14, 42],
    hemisphere: ['#fde68a', '#0f0a06', 0.45],
    bloom: 0.9,
  },
  civilization: {
    Room: CivilizationHallRoom,
    layout: CIVILIZATION_LAYOUT,
    background: '#120d1f',
    fog: ['#1a1326', 22, 70],
    hemisphere: ['#fde68a', '#120d1f', 0.5],
    bloom: 0.95,
  },
}
