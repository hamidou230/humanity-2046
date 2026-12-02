import { Billboard } from '@react-three/drei'
import { CanvasLabel } from '../core/CanvasLabel'
import { labelFont } from '../core/fonts'
import { neon } from '../core/neon'
import { TIMELINE_RADIUS, TIMELINE_YEARS } from './layout'

const CURRENT_YEAR = 2026

/**
 * The 2006–2046 timeline (EF-02): a ring of light on the floor around the
 * Earth, with one standing marker per decade. Past years in gold (documented
 * history), future years in violet (projections), "now" in cyan.
 * Clicking a year opens the Time Machine on that year.
 */
export function TimelineRing({ onSelectYear }) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.025, 0]}>
        <ringGeometry args={[TIMELINE_RADIUS - 0.015, TIMELINE_RADIUS + 0.015, 128]} />
        <meshBasicMaterial color={neon('#e9b949', 1.3)} toneMapped={false} />
      </mesh>

      {TIMELINE_YEARS.map((year, index) => {
        // Spread the five years over the front half-circle, facing the visitor's start point.
        const angle = (-48 + index * 24) * (Math.PI / 180)
        const x = Math.sin(angle) * TIMELINE_RADIUS
        const z = Math.cos(angle) * TIMELINE_RADIUS
        const color = year < CURRENT_YEAR ? '#e9b949' : year === CURRENT_YEAR ? '#2ee6ff' : '#8b5cf6'
        return (
          <group
            key={year}
            position={[x, 0, z]}
            rotation-y={angle}
            onClick={(event) => {
              if (event.delta > 6) return
              event.stopPropagation()
              onSelectYear(year)
            }}
          >
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.7, 12]} />
              <meshBasicMaterial color={neon(color, 1.6)} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.72, 0]}>
              <sphereGeometry args={[0.05, 16, 16]} />
              <meshBasicMaterial color={neon(color, 4)} toneMapped={false} />
            </mesh>
            {/* Billboard: the year always faces the visitor, from any angle. */}
            <Billboard position={[0, 0.95, 0]}>
              <CanvasLabel text={String(year)} font={labelFont('tech')} color={color} height={0.15} glow={10} />
            </Billboard>
          </group>
        )
      })}
    </group>
  )
}
