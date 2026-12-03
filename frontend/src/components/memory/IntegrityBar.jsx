/** Integrity gauge of a memory: green when saved, amber then red as it fades. */
export function IntegrityBar({ value, saved, label }) {
  const color = saved ? '#5df2b0' : value > 60 ? '#f5b26b' : '#ff5f7a'
  return (
    <div>
      <div className="flex items-center justify-between font-tech text-[0.6rem] uppercase tracking-[0.2em]" style={{ color }}>
        <span>{label}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/10" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label={label}>
        <div className="h-full rounded-full transition-[width] duration-1000" style={{ width: `${value}%`, background: color, boxShadow: `0 0 10px ${color}` }} />
      </div>
    </div>
  )
}
