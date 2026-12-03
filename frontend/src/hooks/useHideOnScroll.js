import { useEffect, useState } from 'react'

/**
 * True while the visitor scrolls down the page, false as soon as they
 * scroll back up or reach the top: bars get out of the way while reading
 * and come back when wanted. Pages that do not scroll (3D halls) never hide.
 */
export function useHideOnScroll({ threshold = 8, topZone = 64 } = {}) {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    let frame = 0
    const update = () => {
      frame = 0
      const y = window.scrollY
      if (y < topZone) setHidden(false)
      else if (y - last > threshold) setHidden(true)
      else if (last - y > threshold) setHidden(false)
      if (Math.abs(y - last) > threshold || y < topZone) last = y
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [threshold, topZone])
  return hidden
}
