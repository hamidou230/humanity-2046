import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { clamp, displacement, nearestPoint, resolveCollisions } from './movement'
import { readAxes } from './input'

const EYE_HEIGHT = 1.7
const WALK_SPEED = 4 // m/s
const RUN_SPEED = 7.5
const TURN_SPEED = 1.9 // rad/s with arrow keys
const LOOK_SENSITIVITY = 0.0042 // rad per dragged pixel
const MAX_PITCH = 0.6
const BASE_FOV = 70
const FOCUS_FOV = 58

/**
 * Moves the camera like a visitor walking: reads the shared input state,
 * applies collisions, reports which point of interest is near, and zooms
 * slightly when something is focused (EF-03 "zoom animé").
 *
 * Props:
 *  - input, spawn {x, z, yaw}, bounds (see resolveCollisions)
 *  - points: [{ x, z }] points of interest (doors, exhibits)
 *  - nearDistance: distance under which a point becomes "near"
 *  - onNearChange(index|null): called only when the nearest point changes
 *  - triggerDistance + onTrigger(index): walking into a point (e.g. through a door)
 *  - focused: boolean, narrows the field of view
 */
export function FirstPersonRig({
  input,
  spawn,
  bounds,
  points = [],
  nearDistance = 4,
  onNearChange,
  triggerDistance = 0,
  onTrigger,
  focused = false,
  reducedMotion = false,
}) {
  const camera = useThree((state) => state.camera)
  const player = useRef({ x: spawn.x, z: spawn.z, yaw: spawn.yaw, pitch: 0, bob: 0 })
  const nearIndex = useRef(null)
  const triggered = useRef(false)

  useEffect(() => {
    camera.rotation.order = 'YXZ'
    camera.position.set(spawn.x, EYE_HEIGHT, spawn.z)
  }, [camera, spawn])

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1) // avoid huge jumps after a tab switch
    const p = player.current
    const axes = readAxes(input)

    // Look: drag + arrow keys.
    p.yaw -= input.lookDelta.x * LOOK_SENSITIVITY
    p.pitch = clamp(p.pitch - input.lookDelta.y * LOOK_SENSITIVITY, -MAX_PITCH, MAX_PITCH)
    input.lookDelta.x = 0
    input.lookDelta.y = 0
    p.yaw += axes.turn * TURN_SPEED * delta

    // Move + collide.
    const speed = axes.run ? RUN_SPEED : WALK_SPEED
    const move = displacement(p.yaw, axes.forward, axes.strafe, speed * delta)
    const moving = move.x !== 0 || move.z !== 0
    if (moving) input.moved = true
    const next = resolveCollisions({ x: p.x + move.x, z: p.z + move.z }, bounds)
    p.x = next.x
    p.z = next.z

    // Subtle head bob while walking (disabled with reduced motion).
    p.bob = moving && !reducedMotion ? p.bob + delta * speed * 2.2 : p.bob * 0.9
    const bobOffset = reducedMotion ? 0 : Math.sin(p.bob) * 0.035

    camera.position.set(p.x, EYE_HEIGHT + bobOffset, p.z)
    camera.rotation.set(p.pitch, p.yaw, 0)

    // Field-of-view zoom towards the focused element.
    const targetFov = focused ? FOCUS_FOV : BASE_FOV
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = reducedMotion ? targetFov : camera.fov + (targetFov - camera.fov) * Math.min(1, delta * 4)
      camera.updateProjectionMatrix()
    }

    // Points of interest.
    const near = nearestPoint(p, points, nearDistance)
    const index = near ? near.index : null
    if (index !== nearIndex.current) {
      nearIndex.current = index
      onNearChange?.(index)
    }
    if (onTrigger && near && near.distance < triggerDistance && !triggered.current) {
      triggered.current = true
      onTrigger(near.index)
    }
  })

  return null
}
