import { AdditiveBlending, DoubleSide } from 'three'
import { neon } from '../core/neon'
import { HoloGlobe } from '../core/HoloGlobe'
import { PEDESTAL_RADIUS } from './layout'

const GLOBE_Y = 3.7

/** Holographic Earth (EF-02): dotted continents, atmosphere glow, orbiting satellites. */
export function HoloEarth({ reducedMotion, lowPower }) {
  return (
    <group>
      {/* Pedestal with neon rims */}
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[PEDESTAL_RADIUS * 0.8, PEDESTAL_RADIUS * 0.9, 0.6, 64]} />
        <meshStandardMaterial color="#101a3d" roughness={0.3} metalness={0.85} />
      </mesh>
      {/* Light band around the pedestal */}
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[PEDESTAL_RADIUS * 0.885, PEDESTAL_RADIUS * 0.885, 0.04, 64, 1, true]} />
        <meshBasicMaterial color={neon('#e9b949', 1.8)} toneMapped={false} />
      </mesh>
      {[PEDESTAL_RADIUS * 0.8 - 0.15, PEDESTAL_RADIUS * 0.8 - 0.45].map((r, i) => (
        <mesh key={r} position={[0, 0.615, 0]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[r - 0.04, r, 128]} />
          <meshBasicMaterial color={neon(i ? '#8b5cf6' : '#2ee6ff', 3)} toneMapped={false} />
        </mesh>
      ))}

      {/* Projection beam */}
      <mesh position={[0, 1.75, 0]}>
        <cylinderGeometry args={[1.6, PEDESTAL_RADIUS * 0.8 - 0.4, 2.3, 64, 1, true]} />
        <meshBasicMaterial color="#2ee6ff" transparent opacity={0.05} side={DoubleSide} depthWrite={false} blending={AdditiveBlending} />
      </mesh>

      <group position={[0, GLOBE_Y, 0]}>
        <HoloGlobe reducedMotion={reducedMotion} lowPower={lowPower} />
        <pointLight color="#2ee6ff" intensity={22} distance={16} decay={1.6} />
      </group>
    </group>
  )
}
