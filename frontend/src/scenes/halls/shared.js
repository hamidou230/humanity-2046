import { useFrame } from '@react-three/fiber'

/** Deterministic pseudo-random generator: the same scene on every visit. */
export function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** Point on a sphere from latitude / longitude in degrees (same convention as useLandPoints). */
export function latLon(lat, lon, radius) {
  const la = (lat * Math.PI) / 180
  const lo = (lon * Math.PI) / 180
  return [Math.cos(la) * Math.sin(lo) * radius, Math.sin(la) * radius, Math.cos(la) * Math.cos(lo) * radius]
}

/** A click that is not the end of a drag (dragging looks around). */
export function isClick(event) {
  return event.delta <= 6
}

/** Angle in (−π, π]. */
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

/**
 * Turns a centrepiece (a group at the origin) slowly; when a point is
 * selected, turns it until that point faces the visitor.
 * `focusAngle`: local angle atan2(x, z) of the selected point, or null.
 */
export function useFaceVisitor(ref, focusAngle, { idleSpeed = 0.08, reducedMotion }) {
  useFrame(({ camera }, delta) => {
    const group = ref.current
    if (!group) return
    if (focusAngle === null || focusAngle === undefined) {
      if (!reducedMotion) group.rotation.y += idleSpeed * delta
      return
    }
    const target = Math.atan2(camera.position.x, camera.position.z) - focusAngle
    const step = wrap(target - group.rotation.y)
    group.rotation.y += reducedMotion ? step : step * Math.min(1, delta * 3)
  })
}

/** Advances `uTime` of a shader mesh (R3F copies uniforms into the material: update the material's own). */
export function useShaderTime(meshRef, reducedMotion) {
  useFrame((_, delta) => {
    const uniforms = meshRef.current?.material.uniforms
    if (uniforms && !reducedMotion) uniforms.uTime.value += delta
  })
}
