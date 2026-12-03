import { useLayoutEffect, useMemo, useRef } from 'react'
import { Object3D } from 'three'
import { wrap } from './shared'

/**
 * Vertical light strips around the wall, leaving the exit free.
 * `color` is a THREE.Color (use neon()).
 */
export function WallStrips({ layout, count = 36, height, width = 0.04, y, color, inset = 0.05, gap = 0.25 }) {
  const stripsRef = useRef(null)
  const angles = useMemo(() => {
    const list = []
    for (let i = 0; i < count; i += 1) {
      const angle = ((i + 0.5) / count) * Math.PI * 2
      if (Math.abs(wrap(angle - layout.exitAngle)) > gap) list.push(angle)
    }
    return list
  }, [count, layout.exitAngle, gap])
  const stripHeight = height ?? layout.wallHeight * 0.8

  useLayoutEffect(() => {
    const dummy = new Object3D()
    const r = layout.roomRadius - inset
    angles.forEach((angle, i) => {
      dummy.position.set(Math.sin(angle) * r, y ?? layout.wallHeight / 2, Math.cos(angle) * r)
      dummy.rotation.set(0, angle, 0)
      dummy.updateMatrix()
      stripsRef.current.setMatrixAt(i, dummy.matrix)
    })
    stripsRef.current.instanceMatrix.needsUpdate = true
  }, [angles, layout, inset, y])

  return (
    <instancedMesh ref={stripsRef} args={[undefined, undefined, angles.length]}>
      <boxGeometry args={[width, stripHeight, width]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </instancedMesh>
  )
}

