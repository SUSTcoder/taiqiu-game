import type { TableView } from '../renderer/src'
type Point = { x: number; y: number }
type Cursor = Pick<PointerEvent, 'clientX' | 'clientY' | 'pointerType' | 'shiftKey'>

// Horizontal CSS pixels per millisecond. Scale only the new delta: no inertial motion.
export function aimGain(distance: number, elapsedMs: number) {
  const speed = Math.abs(distance) / Math.max(1, Math.min(40, elapsedMs))
  const t = Math.max(0, Math.min(1, (speed - 0.075) / 0.77))
  return 0.14 + 0.86 * t * t * (3 - 2 * t)
}

export function pointerAim(
  e: Cursor,
  previousX: number | null,
  view: Pick<TableView, 'aimCamera' | 'pick' | 'sightMagnification'>,
  white: Point | undefined,
  angle: number,
  fine: boolean,
  elapsedMs?: number,
): number | null {
  if (!white) return null
  const camera = view.aimCamera()
  // These cameras turn with the cue. Projecting the same pixel again would
  // feed the previous turn back into the aim, even on a stationary click.
  if (e.pointerType === 'mouse' && (camera === 'player' || camera === 'cue')) {
    if (previousX === null || previousX === e.clientX) return null
    const gain = elapsedMs === undefined ? 1 : aimGain(e.clientX - previousX, elapsedMs)
    const sensitivity = 0.0032 * (e.shiftKey || fine ? 0.08 : gain) / view.sightMagnification()
    const next = angle - (e.clientX - previousX) * sensitivity
    return Math.atan2(Math.sin(next), Math.cos(next))
  }
  const point = view.pick(e.clientX, e.clientY)
  if (!point || Math.hypot(white.x - point.x, point.y - white.y) <= 0.025) return null
  return Math.atan2(white.x - point.x, point.y - white.y)
}
