/**
 * CSS font strings (at 100px) for <CanvasLabel>, matching the design system.
 * Arabic text uses IBM Plex Sans Arabic, since the Latin fonts have no Arabic glyphs.
 */
export function labelFont(role, lang) {
  if (lang === 'ar' && role !== 'tech') return '600 100px "IBM Plex Sans Arabic"'
  if (role === 'tech') return '700 100px "Orbitron Variable"'
  return '600 100px "Space Grotesk Variable"'
}
