import { describe, expect, it } from 'vitest'
import { displacement, nearestPoint, PLAYER_RADIUS, resolveCollisions } from '../scenes/core/movement'

const close = (value, expected) => expect(value).toBeCloseTo(expected, 5)

describe('displacement', () => {
  it('moves forward towards -Z when yaw is 0', () => {
    const move = displacement(0, 1, 0, 2)
    close(move.x, 0)
    close(move.z, -2)
  })

  it('strafes right towards +X when yaw is 0', () => {
    const move = displacement(0, 0, 1, 1)
    close(move.x, 1)
    close(move.z, 0)
  })

  it('turning left by 90° makes forward point to -X', () => {
    const move = displacement(Math.PI / 2, 1, 0, 1)
    close(move.x, -1)
    close(move.z, 0)
  })

  it('does not go faster diagonally', () => {
    const move = displacement(0, 1, 1, 1)
    close(Math.hypot(move.x, move.z), 1)
  })
})

describe('resolveCollisions', () => {
  it('keeps the player inside a circular room', () => {
    const p = resolveCollisions({ x: 20, z: 0 }, { radius: 10 })
    close(p.x, 10 - PLAYER_RADIUS)
    close(p.z, 0)
  })

  it('pushes the player out of an obstacle', () => {
    const p = resolveCollisions({ x: 0.5, z: 0 }, { obstacles: [{ x: 0, z: 0, radius: 2 }] })
    close(p.x, 2 + PLAYER_RADIUS)
  })

  it('keeps the player inside a rectangular room', () => {
    const p = resolveCollisions({ x: -50, z: 50 }, { rect: { minX: -5, maxX: 5, minZ: -8, maxZ: 8 } })
    close(p.x, -5 + PLAYER_RADIUS)
    close(p.z, 8 - PLAYER_RADIUS)
  })
})

describe('nearestPoint', () => {
  const points = [
    { x: 0, z: 0 },
    { x: 5, z: 0 },
  ]

  it('returns the closest point in range', () => {
    expect(nearestPoint({ x: 4, z: 0 }, points, 3)).toEqual({ index: 1, distance: 1 })
  })

  it('returns null when nothing is in range', () => {
    expect(nearestPoint({ x: 20, z: 0 }, points, 3)).toBeNull()
  })

  it('measures the distance to the edge of a large object', () => {
    const big = [{ x: 0, z: 0, radius: 2 }]
    expect(nearestPoint({ x: 4.5, z: 0 }, big, 3)).toEqual({ index: 0, distance: 2.5 })
    expect(nearestPoint({ x: 6, z: 0 }, big, 3)).toBeNull()
  })
})
