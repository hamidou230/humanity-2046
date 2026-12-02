import { Bot, BrainCircuit, Building2, HeartPulse, Leaf, Rocket } from 'lucide-react'

/**
 * The six exhibition halls (cahier des charges §6).
 * Names and taglines live in the i18n dictionaries under `halls.<id>`.
 * `accent` gives each hall its own visual identity; `transition` names the
 * entry transition required by §6 (implemented in phase 3).
 */
export const HALLS = [
  { id: 'ai', number: '01', accent: '#8b5cf6', icon: BrainCircuit, transition: 'digital' },
  { id: 'space', number: '02', accent: '#2ee6ff', icon: Rocket, transition: 'space-travel' },
  { id: 'green', number: '03', accent: '#34d399', icon: Leaf, transition: 'organic' },
  { id: 'medical', number: '04', accent: '#f472b6', icon: HeartPulse, transition: 'holographic' },
  { id: 'robotics', number: '05', accent: '#f59e0b', icon: Bot, transition: 'mechanical' },
  { id: 'civilization', number: '06', accent: '#e9b949', icon: Building2, transition: 'architectural' },
]

export function findHall(id) {
  return HALLS.find((hall) => hall.id === id) ?? null
}
