/**
 * NOVA's face: a small hologram with a turning ring, eyes that blink and a
 * mouth that moves while she speaks (CSS animations, neutralised by the
 * reduced-motion setting like every CSS animation of the site).
 */
export function GuideAvatar({ speaking = false, size = 48, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="nova-glow" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#2ee6ff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.08" />
        </radialGradient>
        <linearGradient id="nova-visor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0c1838" />
          <stop offset="100%" stopColor="#1b0f3d" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill="url(#nova-glow)" />
      <circle className="guide-ring" cx="24" cy="24" r="22" fill="none" stroke="#2ee6ff" strokeWidth="1.2" strokeDasharray="6 4 18 4" opacity="0.9" />
      <rect x="11" y="14" width="26" height="20" rx="9" fill="url(#nova-visor)" stroke="#8b5cf6" strokeWidth="1.2" />
      <ellipse className="guide-eye" cx="19" cy="22.5" rx="2.4" ry="3" fill="#7dfcff" />
      <ellipse className="guide-eye" cx="29" cy="22.5" rx="2.4" ry="3" fill="#7dfcff" />
      <rect className="guide-mouth" data-speaking={speaking} x="20.5" y="28.5" width="7" height="1.6" rx="0.8" fill="#c9a6ff" />
      <path d="M24 2 v5" stroke="#2ee6ff" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="24" cy="2.5" r="1.6" fill="#2ee6ff" />
    </svg>
  )
}
