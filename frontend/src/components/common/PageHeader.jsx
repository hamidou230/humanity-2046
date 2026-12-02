/** Standard page heading: small Orbitron eyebrow + Space Grotesk title + lead text. */
export function PageHeader({ eyebrow, title, lead, accent }) {
  return (
    <header className="mx-auto max-w-3xl text-center">
      {eyebrow && (
        <p className="font-tech text-[0.7rem] uppercase tracking-[0.35em]" style={{ color: accent ?? 'var(--color-neon)' }}>
          {eyebrow}
        </p>
      )}
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{title}</h1>
      {lead && <p className="mt-5 text-base leading-relaxed text-ink-dim text-pretty sm:text-lg">{lead}</p>}
    </header>
  )
}
