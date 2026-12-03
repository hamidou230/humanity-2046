/**
 * Certificate « HUMANITY 2046 – OFFICIAL EXPLORER » (EF-14), drawn on a 2D
 * canvas with the site's own fonts: it can be downloaded as a PNG image or
 * shared, without any extra library or server.
 */
export const CERT_WIDTH = 1600
export const CERT_HEIGHT = 1130
export const NAME_MAX = 24

/** Only a name or nickname is asked (§5.2): trimmed, single spaces, no control characters, 24 characters at most. */
export function cleanName(raw) {
  return Array.from(
    String(raw ?? '')
      .replace(/[\p{C}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim(),
  )
    .slice(0, NAME_MAX)
    .join('')
}

/** Short serial number, the same for the same name and day: « H2046-XXXXXX ». */
export function serialFor(name, dateKey) {
  let hash = 2166136261
  for (const char of `${name}|${dateKey}`) {
    hash ^= char.codePointAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return `H2046-${(hash >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(-6)}`
}

const FONTS = ['700 64px "Orbitron Variable"', '600 64px "Space Grotesk Variable"', '400 64px "Inter Variable"', '600 64px "IBM Plex Sans Arabic"', '400 64px "IBM Plex Sans Arabic"']

/** Waits for the web fonts, so the canvas never draws with a fallback font. */
export async function loadCertificateFonts() {
  if (!document.fonts?.load) return
  await Promise.all(FONTS.map((font) => document.fonts.load(font).catch(() => undefined)))
}

/**
 * Draws the certificate. `data`: { t, lang, dir, name, date, serial,
 * stats: [{ label, value }], badges: [{ name, accent, done }] }.
 */
export function drawCertificate(ctx, { t, lang, dir, name, date, serial, stats, badges }) {
  const W = CERT_WIDTH
  const H = CERT_HEIGHT
  const arabic = lang === 'ar'
  const display = (weight, size) => (arabic ? `${weight} ${size}px "IBM Plex Sans Arabic"` : `${weight} ${size}px "Space Grotesk Variable"`)
  const body = (size) => (arabic ? `400 ${size}px "IBM Plex Sans Arabic"` : `400 ${size}px "Inter Variable"`)
  const tech = (size) => `700 ${size}px "Orbitron Variable"`

  const text = (value, x, y, font, color, { align = 'center', spacing = 0, glow = 0, maxWidth } = {}) => {
    ctx.save()
    ctx.font = font
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.direction = dir
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`
    if (glow) {
      ctx.shadowColor = color
      ctx.shadowBlur = glow
    }
    ctx.fillText(value, x, y, maxWidth)
    ctx.restore()
  }

  // Background: deep night with a cyan / violet glow.
  ctx.fillStyle = '#04060d'
  ctx.fillRect(0, 0, W, H)
  const glowA = ctx.createRadialGradient(W * 0.2, H * 0.1, 0, W * 0.2, H * 0.1, W * 0.7)
  glowA.addColorStop(0, 'rgba(46, 230, 255, 0.20)')
  glowA.addColorStop(1, 'rgba(46, 230, 255, 0)')
  ctx.fillStyle = glowA
  ctx.fillRect(0, 0, W, H)
  const glowB = ctx.createRadialGradient(W * 0.85, H * 0.95, 0, W * 0.85, H * 0.95, W * 0.6)
  glowB.addColorStop(0, 'rgba(181, 140, 255, 0.22)')
  glowB.addColorStop(1, 'rgba(181, 140, 255, 0)')
  ctx.fillStyle = glowB
  ctx.fillRect(0, 0, W, H)

  // Fine holographic grid.
  ctx.strokeStyle = 'rgba(46, 230, 255, 0.05)'
  ctx.lineWidth = 1
  for (let x = 0; x <= W; x += 40) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, H)
    ctx.stroke()
  }
  for (let y = 0; y <= H; y += 40) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
    ctx.stroke()
  }

  // Double frame: gold outside, cyan inside, with corner brackets.
  ctx.strokeStyle = '#e9b949'
  ctx.lineWidth = 3
  ctx.strokeRect(36, 36, W - 72, H - 72)
  ctx.strokeStyle = 'rgba(46, 230, 255, 0.55)'
  ctx.lineWidth = 1.5
  ctx.strokeRect(56, 56, W - 112, H - 112)
  ctx.strokeStyle = '#2ee6ff'
  ctx.lineWidth = 5
  for (const [x, y, sx, sy] of [
    [56, 56, 1, 1],
    [W - 56, 56, -1, 1],
    [56, H - 56, 1, -1],
    [W - 56, H - 56, -1, -1],
  ]) {
    ctx.beginPath()
    ctx.moveTo(x, y + sy * 70)
    ctx.lineTo(x, y)
    ctx.lineTo(x + sx * 70, y)
    ctx.stroke()
  }

  const cx = W / 2
  text('HUMANITY 2046', cx, 150, tech(40), '#2ee6ff', { spacing: 14, glow: 18 })
  text(t('brand.subtitle'), cx, 205, body(26), '#a9b4d6', { spacing: 2 })
  text('OFFICIAL EXPLORER', cx, 300, tech(76), '#e9b949', { spacing: 10, glow: 24 })

  // Thin gradient line.
  const line = ctx.createLinearGradient(cx - 420, 0, cx + 420, 0)
  line.addColorStop(0, 'rgba(46, 230, 255, 0)')
  line.addColorStop(0.5, '#2ee6ff')
  line.addColorStop(1, 'rgba(46, 230, 255, 0)')
  ctx.fillStyle = line
  ctx.fillRect(cx - 420, 362, 840, 2)

  text(t('certificate.awardedTo'), cx, 425, body(30), '#a9b4d6')
  text(name, cx, 510, display(600, 92), '#f4f7ff', { glow: 16, maxWidth: W - 300 })
  text(t('certificate.reason'), cx, 595, body(30), '#cfd7f2', { maxWidth: W - 320 })

  // Statistics in four boxes.
  const boxW = 250
  const gap = 30
  const startX = cx - (stats.length * boxW + (stats.length - 1) * gap) / 2
  stats.forEach((stat, i) => {
    const x = startX + i * (boxW + gap)
    ctx.fillStyle = 'rgba(11, 20, 48, 0.85)'
    ctx.strokeStyle = 'rgba(46, 230, 255, 0.35)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(x, 655, boxW, 120, 18)
    else ctx.rect(x, 655, boxW, 120)
    ctx.fill()
    ctx.stroke()
    text(stat.value, x + boxW / 2, 700, tech(42), '#2ee6ff', { glow: 10 })
    text(stat.label, x + boxW / 2, 748, body(22), '#a9b4d6', { maxWidth: boxW - 20 })
  })

  // Badges: one medallion each, lit when earned.
  const badgeGap = 190
  const badgeX = cx - ((badges.length - 1) * badgeGap) / 2
  badges.forEach((badge, i) => {
    const x = badgeX + i * badgeGap
    const y = 845
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, 30, 0, Math.PI * 2)
    ctx.fillStyle = badge.done ? `${badge.accent}33` : 'rgba(244, 247, 255, 0.04)'
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = badge.done ? badge.accent : 'rgba(244, 247, 255, 0.15)'
    if (badge.done) {
      ctx.shadowColor = badge.accent
      ctx.shadowBlur = 16
    }
    ctx.stroke()
    ctx.restore()
    if (badge.done) {
      // Check mark
      ctx.save()
      ctx.strokeStyle = badge.accent
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x - 11, y)
      ctx.lineTo(x - 3, y + 9)
      ctx.lineTo(x + 13, y - 9)
      ctx.stroke()
      ctx.restore()
    }
    text(badge.name, x, y + 52, body(19), badge.done ? '#f4f7ff' : '#5b6688', { maxWidth: badgeGap - 12 })
  })

  // Footer: date, seal, serial.
  const startSide = dir === 'rtl' ? W - 130 : 130
  const endSide = dir === 'rtl' ? 130 : W - 130
  const startAlign = dir === 'rtl' ? 'right' : 'left'
  const endAlign = dir === 'rtl' ? 'left' : 'right'
  text(t('certificate.date'), startSide, 955, body(20), '#a9b4d6', { align: startAlign })
  text(date, startSide, 990, display(600, 28), '#f4f7ff', { align: startAlign })
  text(t('certificate.serial'), endSide, 955, body(20), '#a9b4d6', { align: endAlign })
  text(serial, endSide, 990, tech(24), '#e9b949', { align: endAlign, spacing: 3 })

  // Seal
  ctx.save()
  ctx.translate(cx, 972)
  ctx.strokeStyle = '#e9b949'
  ctx.shadowColor = '#e9b949'
  ctx.shadowBlur = 14
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, 0, 62, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = 1.5
  ctx.setLineDash([4, 6])
  ctx.beginPath()
  ctx.arc(0, 0, 50, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
  text('2046', cx, 962, tech(24), '#e9b949', { glow: 10 })
  text('VIKINGS', cx, 995, tech(13), '#e9b949', { spacing: 4 })

  text(t('brand.team'), cx, 1056, body(18), '#6f7aa0')
}
