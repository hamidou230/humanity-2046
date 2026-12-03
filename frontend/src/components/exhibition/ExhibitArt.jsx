import { useId } from 'react'

/*
 * Small animated line drawings for the temporary exhibition: plain SVG +
 * CSS animations (styles/index.css, `xa-*`), so the page stays light and
 * works without 3D. Animations stop with reduced motion.
 * No brand logo is drawn: only generic shapes (bubbles, photo, gamepad…).
 */
const delay = (seconds) => ({ animationDelay: `${seconds}s` })

const ART = {
  // Short messages rising one after another.
  message: (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i} className="xa-rise" style={delay(i * 1.2)}>
          <rect x={i === 1 ? 74 : 54} y={40 + i * 24} width="72" height="18" rx="9" />
          <path d={`M ${i === 1 ? 140 : 66} ${58 + i * 24} l ${i === 1 ? 6 : -6} 6 l 2 -6`} />
          <path d={`M ${i === 1 ? 84 : 64} ${49 + i * 24} h ${30 + i * 8}`} strokeOpacity="0.6" />
        </g>
      ))}
    </>
  ),
  // A spiral galaxy and the strange green blob next to it.
  galaxy: (
    <>
      <g className="xa-spin">
        <path d="M 86 70 c 0 -12 18 -14 22 -2 c 5 16 -20 24 -32 10 c -14 -16 6 -40 30 -32" />
        <path d="M 86 70 c 0 12 -18 14 -22 2 c -5 -16 20 -24 32 -10 c 14 16 -6 40 -30 32" />
      </g>
      <circle cx="86" cy="70" r="4" fill="currentColor" />
      <ellipse className="xa-pulse" cx="146" cy="58" rx="18" ry="11" fill="#5df2b0" fillOpacity="0.35" stroke="#5df2b0" />
      {[[30, 30], [170, 110], [150, 24], [40, 112], [120, 120]].map(([x, y]) => (
        <circle key={`${x}-${y}`} className="xa-pulse" style={delay(x / 60)} cx={x} cy={y} r="1.6" fill="currentColor" stroke="none" />
      ))}
    </>
  ),
  // A radio dish and the very short spike in its signal.
  radio: (
    <>
      <path d="M 26 92 a 30 30 0 0 0 42 -42 z" />
      <path d="M 47 71 l 12 -12 M 40 96 l -8 18 h 32 l -8 -18" />
      <path className="xa-trace" d="M 80 90 h 40 l 6 -58 l 6 58 h 50" strokeLinejoin="round" />
      <path d="M 80 112 h 102" strokeOpacity="0.25" />
    </>
  ),
  // A check-in pin becomes a photo.
  photo: (
    <>
      <g className="xa-swap-a">
        <path d="M 100 112 c -18 -24 -26 -36 -26 -50 a 26 26 0 0 1 52 0 c 0 14 -8 26 -26 50 z" />
        <circle cx="100" cy="62" r="9" />
      </g>
      <g className="xa-swap-b">
        <rect x="64" y="34" width="72" height="80" rx="6" />
        <rect x="72" y="42" width="56" height="50" rx="3" strokeOpacity="0.6" />
        <path d="M 72 82 l 16 -14 l 12 10 l 10 -8 l 18 12" />
        <circle cx="114" cy="54" r="5" />
      </g>
    </>
  ),
  // A gamepad becomes chat bubbles.
  game: (
    <>
      <g className="xa-swap-a">
        <path d="M 62 56 h 76 a 22 22 0 0 1 10 40 l -8 6 a 10 10 0 0 1 -16 -4 l -6 -10 h -36 l -6 10 a 10 10 0 0 1 -16 4 l -8 -6 a 22 22 0 0 1 10 -40 z" />
        <path d="M 72 74 h 16 M 80 66 v 16" />
        <circle cx="124" cy="70" r="3" />
        <circle cx="132" cy="78" r="3" />
      </g>
      <g className="xa-swap-b">
        <rect x="46" y="40" width="70" height="30" rx="10" />
        <path d="M 58 70 l -4 10 l 12 -10" />
        <rect x="88" y="78" width="70" height="28" rx="10" />
        <path d="M 146 106 l 4 9 l -12 -9" />
        <path d="M 58 55 h 40 M 100 92 h 44" strokeOpacity="0.6" />
      </g>
    </>
  ),
  // A plastic bottle slowly eaten by small enzymes circling it.
  enzyme: (
    <>
      <path className="xa-eat" d="M 92 26 h 16 v 12 c 10 6 14 14 14 24 v 46 a 6 6 0 0 1 -6 6 h -32 a 6 6 0 0 1 -6 -6 v -46 c 0 -10 4 -18 14 -24 z" />
      {[0, 1, 2].map((i) => (
        <g key={i} className="xa-orbit" style={delay(-i * 2)}>
          <path d="M 150 70 l 8 -5 a 9.4 9.4 0 1 0 0 10 z" fill="currentColor" fillOpacity="0.25" />
        </g>
      ))}
    </>
  ),
  // A medal with a light bulb: the inventors' contest.
  medal: (
    <>
      <path d="M 84 18 l 10 30 M 116 18 l -10 30" />
      <circle cx="100" cy="80" r="30" />
      <circle className="xa-pulse" cx="100" cy="80" r="38" strokeOpacity="0.35" />
      <path d="M 100 64 a 11 11 0 0 1 7 20 v 6 h -14 v -6 a 11 11 0 0 1 7 -20 z M 94 95 h 12" />
    </>
  ),
  // A greenhouse under a dome on the Moon, bubbles of oxygen rising.
  moon: (
    <>
      <path d="M 20 116 q 80 -16 160 0" />
      <path d="M 50 110 a 50 50 0 0 1 100 0" />
      <rect x="64" y="86" width="24" height="16" rx="2" fill="currentColor" fillOpacity="0.3" />
      <path d="M 96 102 h 40" />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} className="xa-rise" style={delay(i * 0.9)} cx={104 + i * 8} cy={92 - (i % 2) * 6} r="3" />
      ))}
      <circle cx="160" cy="30" r="10" strokeOpacity="0.5" />
    </>
  ),
  // A whale and sound waves.
  whale: (
    <>
      <path d="M 30 82 c 10 -26 60 -30 84 -8 c 8 7 16 6 22 -2 l 10 -10 l -2 16 l 12 6 l -16 2 c -10 14 -30 22 -60 20 c -26 -2 -44 -10 -50 -24 z" />
      <circle cx="54" cy="80" r="2" fill="currentColor" />
      <path d="M 66 58 q -2 -10 -10 -14 M 66 58 q 2 -10 10 -14" strokeOpacity="0.8" />
      {[0, 1, 2].map((i) => (
        <path key={i} className="xa-wave" style={delay(i * 0.8)} d={`M ${150 + i * 10} 40 q 8 12 0 24`} />
      ))}
    </>
  ),
}

export function ExhibitArt({ art, accent, className = '' }) {
  // useId may contain ':' or '«»', which break url(#…): keep letters and digits only.
  const filterId = `xa${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <svg viewBox="0 0 200 140" className={className} style={{ color: accent }} aria-hidden="true" focusable="false">
      <defs>
        <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g filter={`url(#${filterId})`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {ART[art]}
      </g>
    </svg>
  )
}
