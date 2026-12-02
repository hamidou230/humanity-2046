import { describe, expect, it } from 'vitest'
import { DICTIONARIES, directionOf, translate } from '../i18n/translate'

function keysOf(node, prefix = '') {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'object' ? keysOf(value, `${prefix}${key}.`) : [`${prefix}${key}`],
  )
}

describe('translate', () => {
  it('returns the string for the requested language', () => {
    expect(translate('en', 'nav.menu')).toBe('Menu')
    expect(translate('ar', 'nav.menu')).toBe('القائمة')
  })

  it('interpolates parameters', () => {
    expect(translate('fr', 'pages.hallLead', { number: '03' })).toBe('Salle 03')
  })

  it('falls back to the key when missing everywhere', () => {
    expect(translate('en', 'does.not.exist')).toBe('does.not.exist')
  })

  it('uses RTL only for Arabic', () => {
    expect(directionOf('ar')).toBe('rtl')
    expect(directionOf('fr')).toBe('ltr')
  })

  it('has the same keys in FR, EN and AR', () => {
    const reference = keysOf(DICTIONARIES.fr).sort()
    expect(keysOf(DICTIONARIES.en).sort()).toEqual(reference)
    expect(keysOf(DICTIONARIES.ar).sort()).toEqual(reference)
  })
})
