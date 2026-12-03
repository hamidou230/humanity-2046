import { Bot, BrainCircuit, Building2, HeartPulse, Leaf, Rocket } from 'lucide-react'

/**
 * The six exhibition halls (cahier des charges §6).
 * Names and taglines live in the i18n dictionaries under `halls.<id>`.
 * `accent` gives each hall its own visual identity; `transition` names the
 * entry transition required by §6 (EF-06, see components/museum/HallTransition.jsx).
 * `walkable`: the hall has its 3D scene (scenes/halls/registry.js).
 * `hotspots`: clickable points of the hall's interactive centrepiece (texts in
 * i18n `hotspots.<hall>.<id>`); `modes`: its optional view modes (texts in
 * `centerpiece.<hall>.modes.<id>`, the first one is the default).
 */
export const HALLS = [
  { id: 'ai', number: '01', accent: '#8b5cf6', icon: BrainCircuit, transition: 'digital', walkable: true },
  {
    id: 'space',
    number: '02',
    accent: '#2ee6ff',
    icon: Rocket,
    transition: 'space-travel',
    walkable: true,
    hotspots: ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'],
  },
  {
    id: 'green',
    number: '03',
    accent: '#34d399',
    icon: Leaf,
    transition: 'organic',
    walkable: true,
    hotspots: ['solar', 'wind', 'forest', 'ocean', 'mobility'],
    modes: ['polluted', 'sustainable'],
  },
  {
    id: 'medical',
    number: '04',
    accent: '#f472b6',
    icon: HeartPulse,
    transition: 'holographic',
    walkable: true,
    hotspots: ['brain', 'eye', 'heart', 'arm', 'dna'],
  },
  {
    id: 'robotics',
    number: '05',
    accent: '#f59e0b',
    icon: Bot,
    transition: 'mechanical',
    walkable: true,
    hotspots: ['head', 'arm', 'hand', 'core', 'legs'],
  },
  {
    id: 'civilization',
    number: '06',
    accent: '#e9b949',
    icon: Building2,
    transition: 'architectural',
    walkable: true,
    hotspots: ['tower', 'transit', 'school', 'farm', 'energy'],
  },
]

export function findHall(id) {
  return HALLS.find((hall) => hall.id === id) ?? null
}
