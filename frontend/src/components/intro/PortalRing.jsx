/**
 * The time gate: concentric rings of light around a glowing core.
 * Pure CSS (gradients + a slow rotation, stopped by the reduced-motion rules).
 */
export function PortalRing() {
  return (
    <div className="relative aspect-square w-[min(84vw,30rem)]" aria-hidden="true">
      {/* Glowing core */}
      <div
        data-portal-core
        className="absolute inset-[12%] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgb(244 247 255 / 0.9) 0%, rgb(46 230 255 / 0.55) 18%, rgb(139 92 246 / 0.35) 45%, transparent 70%)',
          filter: 'blur(6px)',
        }}
      />
      {/* Outer gold ring with tick marks */}
      <div
        className="absolute inset-0 animate-[spin_40s_linear_infinite] rounded-full"
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgb(233 185 73 / 0.9) 0deg 0.6deg, transparent 0.6deg 7.5deg)',
          WebkitMask: 'radial-gradient(circle, transparent 66%, #000 66.5%, #000 69%, transparent 69.5%)',
          mask: 'radial-gradient(circle, transparent 66%, #000 66.5%, #000 69%, transparent 69.5%)',
        }}
      />
      <div
        className="absolute inset-[1%] rounded-full border border-relic/70"
        style={{ boxShadow: '0 0 30px rgb(233 185 73 / 0.35), inset 0 0 30px rgb(233 185 73 / 0.25)' }}
      />
      {/* Cyan energy ring, rotating the other way */}
      <div
        className="absolute inset-[7%] animate-[spin_14s_linear_infinite_reverse] rounded-full"
        style={{
          background: 'conic-gradient(from 0deg, transparent, rgb(46 230 255 / 0.95), transparent 35%, rgb(139 92 246 / 0.9), transparent 70%)',
          WebkitMask: 'radial-gradient(circle, transparent 69%, #000 70%)',
          mask: 'radial-gradient(circle, transparent 69%, #000 70%)',
          filter: 'drop-shadow(0 0 10px rgb(46 230 255 / 0.8))',
        }}
      />
    </div>
  )
}
