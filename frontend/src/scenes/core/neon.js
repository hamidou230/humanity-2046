import { Color } from 'three'

/**
 * A colour pushed above 1.0 so the Bloom pass makes it glow.
 * Use with `toneMapped={false}` materials: `<meshBasicMaterial color={neon('#2ee6ff', 3)} toneMapped={false} />`.
 * Values ≤ 1 stay matte; ~2–4 gives a clear neon halo.
 */
export function neon(hex, intensity = 2.5) {
  return new Color(hex).multiplyScalar(intensity)
}
