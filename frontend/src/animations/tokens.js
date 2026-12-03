/**
 * Animation conventions — HUMANITY 2046
 *
 * 1. GSAP  → cinematic, multi-step sequences (Time Portal, the six hall
 *            entry transitions, 3D camera moves). One timeline per sequence,
 *            created in a `useGSAP`-style effect and killed on unmount.
 * 2. Framer Motion → UI: page transitions, panels, cards, menus.
 * 3. CSS   → micro-interactions only (hover glow, focus, small pulses).
 *
 * Every animation must read `reducedMotion` from useSettings():
 *  - Framer Motion: handled globally by <MotionConfig> in SettingsProvider.
 *  - GSAP: call `gsapDuration(d, reducedMotion)` or skip straight to the end
 *    state with `timeline.progress(1)`.
 *  - CSS: handled globally by the data-motion attribute.
 *
 * Use the shared durations/easings below instead of ad-hoc numbers.
 */

export const DURATION = {
  micro: 0.18,
  ui: 0.35,
  page: 0.6,
  cinematic: 1.4,
}

// Framer Motion takes cubic-bezier arrays; GSAP takes named eases.
export const EASE = {
  portal: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
}
export const GSAP_EASE = {
  portal: 'expo.out',
  inOut: 'power3.inOut',
}

export function gsapDuration(seconds, reducedMotion) {
  return reducedMotion ? 0 : seconds
}

/** Default page transition (used by MuseumLayout). */
export const pageVariants = {
  initial: { opacity: 0, y: 16, filter: 'blur(6px)' },
  animate: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: DURATION.page, ease: EASE.portal },
    // Remove the filter once done: a lingering filter/transform would break
    // position:fixed children (full-screen 3D scenes).
    transitionEnd: { filter: 'none' },
  },
  exit: { opacity: 0, y: -12, filter: 'blur(6px)', transition: { duration: DURATION.ui, ease: EASE.inOut } },
}

/** Staggered list reveal: parent gets `listVariants`, children `itemVariants`. */
export const listVariants = {
  animate: { transition: { staggerChildren: 0.07 } },
}
export const itemVariants = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0, transition: { duration: DURATION.ui, ease: EASE.portal } },
}
