/** Full-area loading state shown while a lazy page / 3D scene loads. */
export function Loader({ label = 'Loading' }) {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[60dvh] flex-col items-center justify-center gap-5">
      <div className="relative size-16" aria-hidden="true">
        <span className="absolute inset-0 rounded-full border-2 border-neon/20" />
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-neon" />
        <span className="absolute inset-4 animate-pulse rounded-full bg-plasma/40" />
      </div>
      <span className="font-tech text-[0.65rem] uppercase tracking-[0.3em] text-ink-dim">{label}</span>
    </div>
  )
}
