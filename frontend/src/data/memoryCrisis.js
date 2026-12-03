import { ARTIFACTS, artifactsOf } from './artifacts'

/**
 * The Memory Crisis (EF-10): "SAVE HUMANITY'S MEMORIES BEFORE THEY DISAPPEAR".
 * One memory per hall gets corrupted; the visitor restores each one with a
 * mini-challenge. Texts in i18n `memory.*`.
 *   - order: put the hall's objects in chronological order;
 *   - quiz: find the problem this object helped solve;
 *   - sequence: repeat a sequence of lights (memory game).
 * Integrity drops with time but never below MIN_INTEGRITY: the fragmented
 * content always stays readable (acceptance criterion of EF-10).
 */
export const MEMORIES = [
  { id: 'chatgpt', hallId: 'ai', challenge: 'order' },
  { id: 'blackhole', hallId: 'space', challenge: 'quiz' },
  { id: 'oceancleanup', hallId: 'green', challenge: 'sequence' },
  { id: 'mrna', hallId: 'medical', challenge: 'order' },
  { id: 'atlas', hallId: 'robotics', challenge: 'quiz' },
  { id: 'iphone', hallId: 'civilization', challenge: 'sequence' },
]

export const MIN_INTEGRITY = 25
/** Mistakes after which NOVA offers to show the solution. */
export const SOLUTION_AFTER = { order: 3, quiz: 2, sequence: 3 }

export const findMemory = (artifactId) => MEMORIES.find((memory) => memory.id === artifactId) ?? null

/** Integrity (%) of a memory `elapsedMs` after the crisis started; each one fades at its own pace. */
export function integrityAt(memoryId, elapsedMs) {
  const index = Math.max(0, MEMORIES.findIndex((memory) => memory.id === memoryId))
  const minutes = Math.max(0, elapsedMs) / 60000
  return Math.max(MIN_INTEGRITY, Math.round(100 - minutes * (8 + index * 2.5)))
}

function seeded(seed) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}
const seedOf = (text) => [...text].reduce((sum, char) => sum * 31 + char.charCodeAt(0), 7) % 100000

/** Fisher–Yates with a seed: the same order for the same attempt. */
export function shuffle(list, seed) {
  const random = seeded(seed)
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/** Order challenge: the hall's objects, shuffled, and the right order (oldest first). */
export function orderChallenge(memory, attempt = 0) {
  const artifacts = artifactsOf(memory.hallId)
  let items = shuffle(artifacts.map((a) => a.id), seedOf(memory.id) + attempt)
  const solution = [...artifacts].sort((a, b) => a.year - b.year).map((a) => a.id)
  // Never start already solved.
  if (items.every((id, i) => id === solution[i])) items = [...items.slice(1), items[0]]
  return { items, solution }
}

/** Quiz challenge: the object's real "problem solved" among two from other halls. */
export function quizChallenge(memory, attempt = 0) {
  const others = Object.entries(ARTIFACTS)
    .filter(([hallId]) => hallId !== memory.hallId)
    .flatMap(([, list]) => list.filter((a) => a.type === 'historical').map((a) => a.id))
  const decoys = shuffle(others, seedOf(memory.id) + 11 * attempt).slice(0, 2)
  return { options: shuffle([memory.id, ...decoys], seedOf(memory.id) + attempt + 3), answer: memory.id }
}

export const SEQUENCE_PADS = [
  { id: 'cyan', color: '#2ee6ff' },
  { id: 'violet', color: '#8b5cf6' },
  { id: 'gold', color: '#f5b26b' },
  { id: 'green', color: '#5df2b0' },
]

/** Sequence challenge: 5 lights to repeat (never the same pad three times in a row). */
export function sequenceChallenge(memory, attempt = 0) {
  const random = seeded(seedOf(memory.id) + attempt * 97)
  const sequence = []
  while (sequence.length < 5) {
    const pad = SEQUENCE_PADS[Math.floor(random() * SEQUENCE_PADS.length)].id
    if (sequence.length >= 2 && sequence.at(-1) === pad && sequence.at(-2) === pad) continue
    sequence.push(pad)
  }
  return { sequence }
}
