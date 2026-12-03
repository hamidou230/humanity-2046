import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { clamp, displacement, nearestPoint, resolveCollisions } from './movement'
import { readAxes } from './input'

const EYE_HEIGHT = 1.7
const WALK_SPEED = 3.2 // m/s — a calm museum pace
const RUN_SPEED = 6
const ACCELERATION = 7 // higher = reaches full speed faster (smooth start/stop)
const TURN_SPEED = 1.6 // rad/s with arrow keys
const LOOK_SENSITIVITY = 0.0032 // rad per dragged pixel
const LOOK_SMOOTHING = 12 // higher = camera follows the drag more tightly
const MAX_PITCH = 0.55
const BASE_FOV = 68
const FOCUS_FOV = 58
const WARP_FOV = 100

const INTRO_DURATION = 2.6 // s, arrival glide
const ENTER_DURATION = 1.1 // s, dive into a door

/**
 * Field of view adapted to the screen shape: on a portrait phone a fixed
 * vertical FOV shows a very narrow slice of the room, so we keep the
 * horizontal FOV around 72° instead (capped so
 * the floor and dome do not fill the screen).
 */
function fovFor(baseFov, aspect) {
  if (aspect >= 1) return baseFov
  const horizontal = (72 * Math.PI) / 180
  const vertical = (2 * Math.atan(Math.tan(horizontal / 2) / aspect) * 180) / Math.PI
  return Math.min(vertical, 96) * (baseFov / BASE_FOV)
}

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const easeInCubic = (t) => t * t * t
// Frame-rate independent exponential smoothing factor.
const smoothing = (rate, delta) => 1 - Math.exp(-rate * delta)
const shortestAngle = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/**
 * Cinematic first-person camera.
 *  - Movement with inertia (smooth acceleration and braking), smoothed look.
 *  - Arrival: the camera glides down into the visitor's eyes (`intro`).
 *  - Exit: when `enterTarget` is set, the camera turns and dives into that
 *    point with a widening field of view, then calls `onEnterComplete`.
 *  - Reports the nearest point of interest and zooms slightly when focused.
 * With reduced motion, intro/exit are instant and head bob is disabled.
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
  intro = true,
  enterTarget = null,
  onEnterComplete,
}) {
  const camera = useThree((state) => state.camera)
  const aspect = useThree((state) => state.size.width / state.size.height)
  const state = useRef(null)
  if (state.current === null) {
    state.current = {
      x: spawn.x,
      z: spawn.z,
      vx: 0,
      vz: 0,
      yaw: spawn.yaw,
      pitch: 0,
      targetYaw: spawn.yaw,
      targetPitch: 0,
      bob: 0,
      introTime: intro && !reducedMotion ? 0 : INTRO_DURATION,
      enter: null, // { fromX, fromZ, fromYaw, toYaw, time, done }
    }
  }
  const nearIndex = useRef(null)
  const triggered = useRef(false)

  useEffect(() => {
    camera.rotation.order = 'YXZ'
  }, [camera])

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1) // avoid huge jumps after a tab switch
    const s = state.current

    // ── Exit: dive into the selected door ─────────────────────────────
    // Near the door the camera physically flies through it. From far away it
    // turns towards the door and zooms in (no flying through the Earth), then
    // the DOM flash takes over.
    if (enterTarget) {
      if (!s.enter) {
        const dx = enterTarget.x - s.x
        const dz = enterTarget.z - s.z
        const distance = Math.hypot(dx, dz)
        const toYaw = Math.atan2(-dx, -dz)
        const near = distance < 7
        s.enter = {
          fromX: s.x,
          fromZ: s.z,
          fromYaw: s.yaw,
          fromPitch: s.pitch,
          toYaw: s.yaw + shortestAngle(s.yaw, toYaw),
          // Look at the centre of the portal (2.2 m high).
          toPitch: Math.atan2(2.2 - EYE_HEIGHT, distance),
          travel: near ? 1 : Math.min(2 / distance, 1),
          toFov: near ? WARP_FOV : clamp((2 * Math.atan(2.4 / distance) * 180) / Math.PI, 12, BASE_FOV),
          fromFov: camera.fov,
          time: 0,
          done: false,
        }
      }
      const e = s.enter
      e.time += delta
      const t = reducedMotion ? 1 : clamp(e.time / ENTER_DURATION, 0, 1)
      const turn = easeInOutCubic(clamp(t * 1.8, 0, 1))
      const push = easeInCubic(t)
      const move = push * e.travel
      camera.position.set(
        e.fromX + (enterTarget.x - e.fromX) * move,
        EYE_HEIGHT + (2.2 - EYE_HEIGHT) * move,
        e.fromZ + (enterTarget.z - e.fromZ) * move,
      )
      camera.rotation.set(e.fromPitch + (e.toPitch - e.fromPitch) * turn, e.fromYaw + (e.toYaw - e.fromYaw) * turn, 0)
      camera.fov = e.fromFov + (e.toFov - e.fromFov) * push
      camera.updateProjectionMatrix()
      if (t >= 1 && !e.done) {
        e.done = true
        onEnterComplete?.()
      }
      return
    }

    const axes = readAxes(input)

    // ── Look: drag + arrow keys, smoothed ─────────────────────────────
    s.targetYaw -= input.lookDelta.x * LOOK_SENSITIVITY
    s.targetPitch = clamp(s.targetPitch - input.lookDelta.y * LOOK_SENSITIVITY, -MAX_PITCH, MAX_PITCH)
    input.lookDelta.x = 0
    input.lookDelta.y = 0
    s.targetYaw += axes.turn * TURN_SPEED * delta
    const lookFactor = reducedMotion ? 1 : smoothing(LOOK_SMOOTHING, delta)
    s.yaw += (s.targetYaw - s.yaw) * lookFactor
    s.pitch += (s.targetPitch - s.pitch) * lookFactor

    // ── Move with inertia + collisions ────────────────────────────────
    const introDone = s.introTime >= INTRO_DURATION
    const speed = axes.run ? RUN_SPEED : WALK_SPEED
    const wanted = introDone ? displacement(s.yaw, axes.forward, axes.strafe, speed) : { x: 0, z: 0 }
    const accel = smoothing(ACCELERATION, delta)
    s.vx += (wanted.x - s.vx) * accel
    s.vz += (wanted.z - s.vz) * accel
    if (Math.abs(s.vx) < 0.001) s.vx = 0
    if (Math.abs(s.vz) < 0.001) s.vz = 0
    if (wanted.x !== 0 || wanted.z !== 0) input.moved = true

    const next = resolveCollisions({ x: s.x + s.vx * delta, z: s.z + s.vz * delta }, bounds)
    s.x = next.x
    s.z = next.z

    // Very subtle head bob, proportional to the actual speed.
    const currentSpeed = Math.hypot(s.vx, s.vz)
    s.bob += delta * currentSpeed * 2.4
    const bobOffset = reducedMotion ? 0 : Math.sin(s.bob) * 0.022 * clamp(currentSpeed / WALK_SPEED, 0, 1)

    // ── Arrival glide: from high above and behind, down into the eyes ──
    let x = s.x
    let y = EYE_HEIGHT + bobOffset
    let z = s.z
    let pitch = s.pitch
    if (!introDone) {
      s.introTime += delta
      const t = easeInOutCubic(clamp(s.introTime / INTRO_DURATION, 0, 1))
      const back = (1 - t) * 4
      x += Math.sin(s.yaw) * back
      z += Math.cos(s.yaw) * back
      y += (1 - t) * 4.5
      pitch += (1 - t) * -0.38
    }
    camera.position.set(x, y, z)
    camera.rotation.set(pitch, s.yaw, 0)

    // ── Field-of-view zoom towards the focused element (EF-03) ────────
    const targetFov = fovFor(focused ? FOCUS_FOV : BASE_FOV, aspect)
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = reducedMotion ? targetFov : camera.fov + (targetFov - camera.fov) * smoothing(4, delta)
      camera.updateProjectionMatrix()
    }

    // ── Points of interest ────────────────────────────────────────────
    const near = nearestPoint(s, points, nearDistance)
    const index = near ? near.index : null
    if (index !== nearIndex.current) {
      nearIndex.current = index
      onNearChange?.(index)
    }
    // Points with `trigger: false` (e.g. a large centrepiece) never trigger.
    if (onTrigger && near && near.distance < triggerDistance && points[near.index].trigger !== false && !triggered.current) {
      triggered.current = true
      onTrigger(near.index)
    }
  })

  return null
}
