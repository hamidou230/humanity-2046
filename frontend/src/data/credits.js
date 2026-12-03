/**
 * Credits page data (cahier des charges §9.2). Every asset added to the
 * project MUST be listed here with its licence and source.
 */
import { ARTIFACTS } from './artifacts'
import { EXHIBITS } from './exhibition'

/** Sources of the historical objects exhibited in the halls (§9.3). */
const SOURCES = Object.values(ARTIFACTS)
  .flat()
  .flatMap((artifact) => [artifact.source, artifact.extraSource].filter(Boolean).map((source) => ({ name: source.label, license: String(artifact.year), url: source.url })))

/** Sources of the temporary exhibition « Inventions nées du hasard » (§6.1). */
const EXHIBITION_SOURCES = EXHIBITS.filter((item) => item.source).map((item) => ({ name: item.source.label, license: String(item.year), url: item.source.url }))

export const CREDITS = {
  sources: SOURCES,
  exhibition: EXHIBITION_SOURCES,
  fonts: [
    { name: 'Space Grotesk', author: 'Florian Karsten', license: 'SIL Open Font License 1.1', url: 'https://fonts.google.com/specimen/Space+Grotesk' },
    { name: 'Inter', author: 'Rasmus Andersson', license: 'SIL Open Font License 1.1', url: 'https://fonts.google.com/specimen/Inter' },
    { name: 'Orbitron', author: 'Matt McInerney', license: 'SIL Open Font License 1.1', url: 'https://fonts.google.com/specimen/Orbitron' },
    { name: 'IBM Plex Sans Arabic', author: 'IBM', license: 'SIL Open Font License 1.1', url: 'https://fonts.google.com/specimen/IBM+Plex+Sans+Arabic' },
  ],
  data: [
    { name: 'Natural Earth — 1:110m land (holographic Earth)', license: 'Public domain', url: 'https://www.naturalearthdata.com/about/terms-of-use/' },
  ],
  libraries: [
    { name: 'React', license: 'MIT', url: 'https://react.dev' },
    { name: 'Vite', license: 'MIT', url: 'https://vite.dev' },
    { name: 'Tailwind CSS', license: 'MIT', url: 'https://tailwindcss.com' },
    { name: 'React Router', license: 'MIT', url: 'https://reactrouter.com' },
    { name: 'GSAP', license: 'GSAP Standard License (free)', url: 'https://gsap.com/licensing/' },
    { name: 'Framer Motion', license: 'MIT', url: 'https://motion.dev' },
    { name: 'Three.js', license: 'MIT', url: 'https://threejs.org' },
    { name: 'React Three Fiber / Drei / Postprocessing', license: 'MIT', url: 'https://pmnd.rs' },
    { name: 'Lucide', license: 'ISC', url: 'https://lucide.dev' },
  ],
}
