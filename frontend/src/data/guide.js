import { ARTIFACTS, artifactsOf } from './artifacts'
import { HALLS, findHall } from './halls'
import { EXHIBITS } from './exhibition'
import { MEMORIES } from './memoryCrisis'
import { nextBadge } from './passport'

/**
 * NOVA, the scripted virtual guide (EF-09, decision: option A).
 * Every answer is built from texts written in advance (i18n `guide.*`)
 * and from the museum's own data: no AI, no free-text understanding.
 * Pure functions, so they can be tested without rendering.
 */

/** Where the visitor is, from the URL. */
export function guideContext(pathname) {
  if (pathname.startsWith('/lobby')) return { kind: 'lobby' }
  if (pathname.startsWith('/time-machine')) return { kind: 'timeMachine' }
  if (pathname.startsWith('/exposition')) return { kind: 'exhibition' }
  if (pathname.startsWith('/lab')) return { kind: 'lab' }
  if (pathname.startsWith('/legacy')) return { kind: 'legacy' }
  const hallMatch = pathname.match(/^\/hall\/([^/]+)/)
  if (hallMatch && findHall(hallMatch[1])) return { kind: 'hall', hallId: hallMatch[1] }
  return { kind: 'other' }
}

/** Greeting shown in the bubble when the visitor arrives somewhere. */
export function greeting(context, t) {
  if (context.kind === 'hall') {
    return t('guide.greet.hall', { hall: t(`halls.${context.hallId}.name`), tagline: t(`halls.${context.hallId}.tagline`) })
  }
  return t(`guide.greet.${context.kind}`)
}

/** Questions offered in this context: `{ id, label, artifactId? }`. */
export function questionsFor(context, t) {
  const list = []
  if (context.kind === 'hall') {
    list.push({ id: 'hallIntro', label: t('guide.q.hallIntro') })
    for (const artifact of artifactsOf(context.hallId)) {
      list.push({ id: 'artifact', artifactId: artifact.id, label: t('guide.q.artifact', { name: t(`artifacts.${artifact.id}.name`) }) })
    }
  }
  if (context.kind === 'lobby') {
    list.push({ id: 'halls', label: t('guide.q.halls') })
    list.push({ id: 'exhibition', label: t('guide.q.exhibition') })
  }
  if (context.kind === 'exhibition') {
    list.push({ id: 'exhibition', label: t('guide.q.exhibitionIntro') })
    list.push({ id: 'exhibitStory', label: t('guide.q.exhibitStory') })
  }
  if (context.kind === 'timeMachine') list.push({ id: 'timeMachine', label: t('guide.q.timeMachine') })
  for (const id of ['where', 'mission', 'badges', 'surprise', 'controls', 'real', 'about']) list.push({ id, label: t(`guide.q.${id}`) })
  return list
}

const allArtifacts = () => Object.entries(ARTIFACTS).flatMap(([hallId, list]) => list.map((artifact) => ({ artifact, hallId })))

/**
 * Answer to a question: `{ text, badge?, actions: [{ label, to }] }`.
 * `options.visitedHalls`: ids already visited; `options.touch`: phone controls;
 * `options.random`: () => [0, 1) (injected so tests are deterministic);
 * `options.crisis`: `{ started, saved }` of the Memory Crisis;
 * `options.visit`: the Museum Passport state (hooks/usePassport.js).
 */
export function answer(question, context, t, { visitedHalls = [], touch = false, random = Math.random, crisis = { started: false, saved: [] }, visit = null } = {}) {
  const hallAction = (hallId) => ({ label: t('guide.actions.goHall', { hall: t(`halls.${hallId}.name`) }), to: `/hall/${hallId}` })
  switch (question.id) {
    case 'where': {
      const next = HALLS.find((hall) => !visitedHalls.includes(hall.id) && hall.id !== context.hallId)
      // Six halls visited: the certificate (EF-14) is unlocked.
      if (!next) {
        const certificate = { label: t('guide.actions.goCertificate'), to: '/certificat' }
        return { text: t('guide.a.whereDone'), actions: context.kind === 'timeMachine' ? [certificate] : [{ label: t('guide.actions.goTimeMachine'), to: '/time-machine' }, certificate] }
      }
      return { text: t('guide.a.where', { hall: t(`halls.${next.id}.name`), tagline: t(`halls.${next.id}.tagline`) }), actions: [hallAction(next.id)] }
    }
    case 'surprise': {
      const pool = allArtifacts()
      const { artifact, hallId } = pool[Math.floor(random() * pool.length)]
      const key = `artifacts.${artifact.id}`
      return {
        text: t('guide.a.surprise', { name: t(`${key}.name`), year: artifact.year, description: t(`${key}.description`) }),
        badge: artifact.type,
        actions: context.hallId === hallId ? [] : [hallAction(hallId)],
      }
    }
    case 'mission': {
      const missionAction = { label: t('guide.actions.goMission'), to: '/mission' }
      if (!crisis.started) return { text: t('guide.a.missionNotStarted'), actions: [missionAction] }
      const left = MEMORIES.filter((memory) => !crisis.saved.includes(memory.id))
      if (left.length === 0) return { text: t('guide.a.missionDone'), actions: [] }
      // Start with the hall the visitor is in, if it holds a corrupted memory.
      const first = left.find((memory) => memory.hallId === context.hallId) ?? left[0]
      return {
        text: t('guide.a.missionLeft', {
          count: left.length,
          list: left.map((memory) => t(`artifacts.${memory.id}.name`)).join(', '),
          hall: t(`halls.${first.hallId}.name`),
        }),
        actions: [...(first.hallId === context.hallId ? [] : [hallAction(first.hallId)]), missionAction],
      }
    }
    // Museum Passport (EF-13): the next badge to earn.
    case 'badges': {
      const passportAction = { label: t('guide.actions.goPassport'), to: '/passport' }
      const state = visit ?? { visitedHalls, years: [], artifacts: [], exhibits: [], novaAsked: true, savedMemories: crisis.saved }
      const badge = nextBadge(state)
      if (!badge) return { text: t('guide.a.badgesDone'), actions: [passportAction] }
      const key = `passport.badges.${badge.id}`
      return {
        text: t('guide.a.badgeNext', { name: t(`${key}.name`), hint: t(`${key}.hint`, { goal: badge.goal }), current: badge.current, goal: badge.goal }),
        actions: [...(badge.to && badge.to !== '/lobby' ? [{ label: t('guide.actions.earnBadge'), to: badge.to }] : []), passportAction],
      }
    }
    case 'controls':
      return { text: t(touch ? 'guide.a.controlsTouch' : 'guide.a.controlsDesktop'), actions: [] }
    case 'halls':
      return { text: t('guide.a.halls'), actions: HALLS.map((hall) => hallAction(hall.id)) }
    case 'hallIntro':
      if (!findHall(context.hallId).hotspots) {
        return { text: t('guide.a.hallIntroSimple', { count: artifactsOf(context.hallId).length, tagline: t(`halls.${context.hallId}.tagline`) }), actions: [] }
      }
      return {
        text: t('guide.a.hallIntro', {
          count: artifactsOf(context.hallId).length,
          centerpiece: t(`centerpiece.${context.hallId}.title`),
          hint: t(`centerpiece.${context.hallId}.hint`),
        }),
        actions: [],
      }
    case 'artifact': {
      const artifact = artifactsOf(context.hallId).find((a) => a.id === question.artifactId)
      const key = `artifacts.${artifact.id}`
      return {
        text: t('guide.a.artifact', { name: t(`${key}.name`), date: t(`${key}.date`), description: t(`${key}.description`), impact: t(`${key}.impact`) }),
        badge: artifact.type,
        actions: [],
      }
    }
    case 'timeMachine':
      return { text: t('guide.a.timeMachine'), actions: [] }
    // Temporary exhibition « Inventions nées du hasard » (§6.1).
    case 'exhibition': {
      const real = EXHIBITS.filter((item) => item.type !== 'fiction').length
      return {
        text: t('guide.a.exhibition', { count: EXHIBITS.length, real, imagined: EXHIBITS.length - real }),
        actions: context.kind === 'exhibition' ? [] : [{ label: t('guide.actions.goExhibition'), to: '/exposition' }],
      }
    }
    case 'exhibitStory': {
      const item = EXHIBITS[Math.floor(random() * EXHIBITS.length)]
      const key = `exhibition.items.${item.id}`
      return {
        text: t('guide.a.exhibitStory', { name: t(`${key}.name`), date: t(`${key}.date`), accident: t(`${key}.accident`), impact: t(`${key}.impact`) }),
        badge: item.type,
        actions: [{ label: t('guide.actions.readStory'), to: `/exposition?story=${item.id}` }],
      }
    }
    default:
      return { text: t(`guide.a.${question.id}`), actions: [] }
  }
}
