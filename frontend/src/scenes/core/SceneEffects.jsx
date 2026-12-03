import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'

/**
 * Shared post-processing for every 3D space:
 *  - Bloom: everything brighter than 1.0 (see core/neon.js) gets a neon halo.
 *  - Vignette: darkens the edges for a cinematic frame.
 * Skipped on low-power devices; lighter on phones (no multisampling).
 */
export function SceneEffects({ lowPower, mobile, bloomIntensity = 1.1 }) {
  if (lowPower) return null
  return (
    <EffectComposer multisampling={mobile ? 0 : 4} disableNormalPass>
      <Bloom mipmapBlur intensity={bloomIntensity} luminanceThreshold={1} luminanceSmoothing={0.25} radius={0.75} />
      <Vignette offset={0.25} darkness={0.75} />
    </EffectComposer>
  )
}
