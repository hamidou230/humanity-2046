import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Award, Download, Lock, PenLine, Share2 } from 'lucide-react'
import { HALLS } from '../data/halls'
import { MEMORIES } from '../data/memoryCrisis'
import { useI18n } from '../i18n/I18nContext'
import { usePassport } from '../hooks/usePassport'
import { readStorage, writeStorage } from '../utils/storage'
import { CERT_HEIGHT, CERT_WIDTH, NAME_MAX, cleanName, drawCertificate, loadCertificateFonts, serialFor } from '../utils/certificate'
import { Button } from '../components/common/Button'
import { GlassPanel } from '../components/common/GlassPanel'

// Only the nickname and the day the certificate was made (§5.2: no other personal data).
const NAME_KEY = 'h2046.explorer'

function loadExplorer() {
  try {
    const saved = JSON.parse(readStorage(NAME_KEY) ?? 'null')
    return saved && typeof saved.name === 'string' && cleanName(saved.name) ? { name: cleanName(saved.name), day: String(saved.day) } : null
  } catch {
    return null
  }
}

/** Can this browser share an image file (phones mostly)? Checked once. */
function canShareFiles() {
  try {
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'h.png', { type: 'image/png' })] })
  } catch {
    return false
  }
}

const toBlob = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
const FILE_NAME = 'humanity-2046-official-explorer.png'

/**
 * Certificate « HUMANITY 2046 – OFFICIAL EXPLORER » (EF-14): unlocked once the
 * six halls are visited (the main experience), personalised with a nickname,
 * downloadable as an image and shareable where the browser allows it.
 */
export default function CertificatePage() {
  const { t, lang, dir } = useI18n()
  const { visit, badges, percent } = usePassport()
  const unlocked = visit.visitedHalls.length >= HALLS.length
  const [explorer, setExplorer] = useState(loadExplorer)
  const [draft, setDraft] = useState(() => explorer?.name ?? '')
  const [editing, setEditing] = useState(!explorer)
  const [shareSupported] = useState(canShareFiles)
  const canvasRef = useRef(null)

  const date = useMemo(() => {
    if (!explorer) return ''
    const locale = lang === 'ar' ? 'ar-u-nu-latn' : lang
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${explorer.day}T12:00:00`))
  }, [explorer, lang])

  // Draws the certificate once the fonts are ready (and again if the language or the visit changes).
  useEffect(() => {
    if (!explorer || editing) return undefined
    let cancelled = false
    loadCertificateFonts().then(() => {
      const ctx = canvasRef.current?.getContext?.('2d')
      if (cancelled || !ctx) return
      drawCertificate(ctx, {
        t,
        lang,
        dir,
        name: explorer.name,
        date,
        serial: serialFor(explorer.name, explorer.day),
        stats: [
          { label: t('passport.stats.halls'), value: `${visit.visitedHalls.length}/${HALLS.length}` },
          { label: t('passport.stats.badges'), value: `${badges.filter((b) => b.done).length}/${badges.length}` },
          { label: t('passport.stats.memories'), value: `${visit.savedMemories.length}/${MEMORIES.length}` },
          { label: t('certificate.progress'), value: `${percent}%` },
        ],
        badges: badges.map((badge) => ({ name: t(`passport.badges.${badge.id}.name`), accent: badge.accent, done: badge.done })),
      })
    })
    return () => {
      cancelled = true
    }
  }, [explorer, editing, t, lang, dir, date, visit, badges, percent])

  const submit = (event) => {
    event.preventDefault()
    const name = cleanName(draft)
    if (!name) return
    const day = explorer?.day ?? new Date().toISOString().slice(0, 10)
    const next = { name, day }
    writeStorage(NAME_KEY, JSON.stringify(next))
    setExplorer(next)
    setDraft(name)
    setEditing(false)
  }

  const download = async () => {
    const blob = await toBlob(canvasRef.current)
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = FILE_NAME
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const share = async () => {
    const blob = await toBlob(canvasRef.current)
    if (!blob) return
    try {
      await navigator.share({ files: [new File([blob], FILE_NAME, { type: 'image/png' })], title: 'HUMANITY 2046', text: t('certificate.shareText') })
    } catch {
      /* the visitor closed the share sheet */
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <header className="text-center">
        <p className="font-tech text-[0.65rem] uppercase tracking-[0.35em] text-relic">OFFICIAL EXPLORER</p>
        <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">{t('certificate.title')}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-ink-dim">{t('certificate.lead')}</p>
      </header>

      {!unlocked ? (
        <GlassPanel className="mx-auto mt-10 max-w-xl p-6 text-center">
          <Lock size={30} aria-hidden="true" className="mx-auto text-ink-dim" />
          <p className="mt-3 text-ink">{t('certificate.locked')}</p>
          <p className="mt-2 font-tech text-xs uppercase tracking-[0.2em] text-neon">{t('certificate.lockedProgress', { count: visit.visitedHalls.length, total: HALLS.length })}</p>
          <div className="mt-3 flex justify-center gap-1.5" aria-hidden="true">
            {HALLS.map((hall) => (
              <span key={hall.id} className="size-2.5 rounded-full" style={{ background: visit.visitedHalls.includes(hall.id) ? hall.accent : 'rgb(244 247 255 / 0.15)' }} />
            ))}
          </div>
          <Button to="/lobby" className="mt-6">
            {t('nav.lobby')}
          </Button>
        </GlassPanel>
      ) : editing ? (
        <GlassPanel as="form" onSubmit={submit} className="mx-auto mt-10 flex max-w-xl flex-col gap-4 p-6">
          <p className="flex items-center gap-2 font-display text-lg font-semibold text-relic">
            <Award size={20} aria-hidden="true" />
            {t('certificate.unlocked')}
          </p>
          <label htmlFor="explorer-name" className="text-sm text-ink">
            {t('certificate.nameLabel')}
          </label>
          <input
            id="explorer-name"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={NAME_MAX}
            autoComplete="nickname"
            placeholder={t('certificate.namePlaceholder')}
            className="rounded-xl border border-ink/20 bg-void/60 px-4 py-3 text-lg text-ink outline-none transition focus:border-neon focus:shadow-[0_0_18px_rgb(46_230_255/0.3)]"
          />
          <p className="text-xs text-ink-dim">{t('certificate.nameHelp')}</p>
          <Button type="submit" disabled={!cleanName(draft)}>
            {t('certificate.create')}
          </Button>
        </GlassPanel>
      ) : (
        <div className="mt-10">
          <motion.div
            className="relative mx-auto overflow-hidden rounded-2xl shadow-[0_0_60px_rgb(46_230_255/0.18)]"
            initial={{ opacity: 0, clipPath: 'inset(49% 0 49% 0 round 16px)' }}
            animate={{ opacity: 1, clipPath: 'inset(0% 0 0% 0 round 16px)' }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <canvas
              ref={canvasRef}
              width={CERT_WIDTH}
              height={CERT_HEIGHT}
              className="block h-auto w-full"
              role="img"
              aria-label={t('certificate.alt', { name: explorer.name })}
            />
            {/* A light sweep crossing the certificate once */}
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-1/4 bg-gradient-to-r from-transparent via-white/15 to-transparent"
              initial={{ left: '-30%' }}
              animate={{ left: '120%' }}
              transition={{ delay: 0.9, duration: 1.4, ease: 'easeInOut' }}
            />
          </motion.div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={download}>
              <Download size={15} aria-hidden="true" />
              {t('certificate.download')}
            </Button>
            {shareSupported && (
              <Button variant="ghost" onClick={share}>
                <Share2 size={15} aria-hidden="true" />
                {t('certificate.share')}
              </Button>
            )}
            <Button variant="ghost" onClick={() => setEditing(true)}>
              <PenLine size={15} aria-hidden="true" />
              {t('certificate.changeName')}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
