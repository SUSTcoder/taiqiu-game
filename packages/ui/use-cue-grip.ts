import { useEffect, useRef, type PointerEvent } from 'react'
import type { TableView } from '../renderer/src'
import type { MeasuredStroke } from '../practice/measured-stroke'
import { startMeasuredPull } from './measured-pull'
import { pointerAim } from './table-aim'

type Gesture = {
  id: number
  canvas: HTMLCanvasElement
  view: TableView
  delivery: ReturnType<typeof startMeasuredPull>
}

/** Hover to aim. Holding locks the bearing and draws the cue; releasing shoots. */
export function useCueGrip(
  view: TableView | null,
  enabled: boolean,
  power: number,
  setPower: (power: number) => void,
  aim: {
    white: { x: number; y: number } | undefined
    fine: boolean
    angle: () => number
    setAngle: (angle: number) => void
  },
  shoot: (stroke: MeasuredStroke) => void,
) {
  const active = useRef<Gesture | null>(null)
  const mouseX = useRef<number | null>(null)
  const mouseTime = useRef(0)
  const live = useRef({ view, enabled, power, setPower, aim, shoot })
  live.current = { view, enabled, power, setPower, aim, shoot }

  function track(e: PointerEvent<HTMLCanvasElement>) {
    if (e.pointerType === 'mouse') {
      mouseX.current = e.clientX
      mouseTime.current = e.timeStamp
    }
  }

  function pointCue(e: PointerEvent<HTMLCanvasElement>, table: TableView, previousX: number | null, elapsedMs?: number) {
    const target = live.current.aim
    const angle = pointerAim(e, previousX, table, target.white, target.angle(), target.fine, elapsedMs)
    if (angle !== null) target.setAngle(angle)
  }

  function finish(cancel: boolean) {
    const gesture = active.current
    if (!gesture) return false
    if (cancel) {
      active.current = null
      gesture.delivery.cancel()
      delete gesture.canvas.dataset.charging
      return true
    }
    // Keep the gesture alive while finish() checks its validity callback.
    const result = gesture.delivery.finish()
    active.current = null
    delete gesture.canvas.dataset.charging
    if (result?.stroke) live.current.shoot(result.stroke)
    return true
  }

  useEffect(() => {
    const stop = () => { mouseX.current = null; finish(true) }
    if (!enabled) stop()
    const visibility = () => { if (document.hidden) stop() }
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      stop()
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [view, enabled])

  return {
    enter: track,
    down(e: PointerEvent<HTMLCanvasElement>) {
      const current = live.current
      if (!current.enabled || !current.view || e.button !== 0 || active.current || current.view.cameraMoving()) return false
      const canvas = e.currentTarget
      track(e)
      pointCue(e, current.view, null)
      canvas.focus({ preventScroll: true })
      canvas.setPointerCapture(e.pointerId)
      canvas.dataset.charging = 'true'
      const gesture = { id: e.pointerId, canvas, view: current.view } as Gesture
      active.current = gesture
      gesture.delivery = startMeasuredPull(
        gesture.view,
        canvas,
        current.power,
        () => live.current.enabled && live.current.view === gesture.view && active.current === gesture,
        (nextPower) => {
          if (active.current === gesture) live.current.setPower(nextPower)
        },
      )
      return true
    },
    move(e: PointerEvent<HTMLCanvasElement>) {
      const current = live.current
      const previousX = mouseX.current
      const elapsedMs = e.timeStamp - mouseTime.current
      track(e)
      if (active.current) return active.current.id === e.pointerId
      if (!current.enabled || !current.view || e.pointerType === 'touch' || current.view.cameraMoving()) return false
      pointCue(e, current.view, previousX, elapsedMs)
      return true
    },
    up(e: PointerEvent<HTMLCanvasElement>) {
      if (active.current?.id !== e.pointerId) return false
      const rect = e.currentTarget.getBoundingClientRect()
      const outside = e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom
      return finish(outside)
    },
    cancel() { mouseX.current = null; return finish(true) },
    get active() { return !!active.current },
  }
}
