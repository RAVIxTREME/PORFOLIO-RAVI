'use client'

import { useEffect, useRef } from 'react'

type Options = {
  // called on a press that didn't move (a tap/click)
  onTap?: () => void
  // called every animation frame while the element is moving
  onFrame?: () => void
  // how far the element leans into horizontal drag velocity
  lean?: number
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const TAP_SLOP = 6

/**
 * Lets an element be grabbed, dragged and thrown; on release a spring pulls it
 * back home with a little overshoot. Writes --dx, --dy (px) and --dr (deg) on
 * the element, so CSS decides how they're applied (usually via `transform`).
 * Adds .is-dragging while held and .is-moving until it settles.
 */
export function useSpringDrag<T extends HTMLElement>({ onTap, onFrame, lean = 0.02 }: Options = {}) {
  const ref = useRef<T>(null)
  const callbacks = useRef({ onTap, onFrame })

  useEffect(() => {
    callbacks.current = { onTap, onFrame }
  })

  useEffect(() => {
    const el = ref.current
    if (!el) return

    let x = 0, y = 0, r = 0
    let vx = 0, vy = 0, vr = 0
    let dragging = false
    let pointer = -1
    let grabX = 0, grabY = 0, startX = 0, startY = 0
    let moved = 0
    let lastMoveT = 0
    let lastT = 0
    let raf = 0

    const write = () => {
      el.style.setProperty('--dx', `${x.toFixed(2)}px`)
      el.style.setProperty('--dy', `${y.toFixed(2)}px`)
      el.style.setProperty('--dr', `${r.toFixed(2)}deg`)
      callbacks.current.onFrame?.()
    }

    const step = (t: number) => {
      const dt = Math.min(0.032, (t - lastT) / 1000 || 0.016)
      lastT = t
      if (!dragging) {
        // underdamped spring back to the origin
        const k = 170
        const c = 13
        vx += (-k * x - c * vx) * dt
        vy += (-k * y - c * vy) * dt
        vr += (-k * r - c * vr) * dt
        x += vx * dt
        y += vy * dt
        r += vr * dt
      }
      write()
      const still =
        !dragging &&
        Math.abs(x) + Math.abs(y) + Math.abs(r) < 0.05 &&
        Math.abs(vx) + Math.abs(vy) + Math.abs(vr) < 0.5
      if (still) {
        x = y = r = vx = vy = vr = 0
        write()
        el.classList.remove('is-moving')
        raf = 0
        return
      }
      raf = requestAnimationFrame(step)
    }

    const run = () => {
      if (raf) return
      lastT = performance.now()
      el.classList.add('is-moving')
      raf = requestAnimationFrame(step)
    }

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || dragging) return
      // links and buttons inside keep working as normal
      if (e.target !== el && (e.target as Element).closest('a, button')) return
      dragging = true
      pointer = e.pointerId
      grabX = e.clientX - x
      grabY = e.clientY - y
      startX = e.clientX
      startY = e.clientY
      moved = 0
      vx = vy = vr = 0
      lastMoveT = performance.now()
      el.setPointerCapture(pointer)
      el.classList.add('is-dragging')
      run()
    }

    const onMove = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointer) return
      const now = performance.now()
      const dt = Math.max(1, now - lastMoveT) / 1000
      lastMoveT = now
      const nx = e.clientX - grabX
      const ny = e.clientY - grabY
      vx = (nx - x) / dt
      vy = (ny - y) / dt
      x = nx
      y = ny
      r += (clamp(vx * lean, -18, 18) - r) * 0.25
      moved = Math.max(moved, Math.hypot(e.clientX - startX, e.clientY - startY))
    }

    const release = (e: PointerEvent, cancelled: boolean) => {
      if (!dragging || e.pointerId !== pointer) return
      dragging = false
      if (el.hasPointerCapture(pointer)) el.releasePointerCapture(pointer)
      el.classList.remove('is-dragging')
      // a pause before letting go means no throw
      if (performance.now() - lastMoveT > 80) vx = vy = 0
      vx = clamp(vx, -3000, 3000)
      vy = clamp(vy, -3000, 3000)
      vr = vx * lean * 4
      if (!cancelled && moved < TAP_SLOP) callbacks.current.onTap?.()
      run()
    }

    const onUp = (e: PointerEvent) => release(e, false)
    const onCancel = (e: PointerEvent) => release(e, true)
    // swallow the click that ends a drag so links inside don't fire
    const onClick = (e: MouseEvent) => {
      if (moved >= TAP_SLOP) {
        e.preventDefault()
        e.stopPropagation()
      }
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onCancel)
    el.addEventListener('click', onClick, true)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onCancel)
      el.removeEventListener('click', onClick, true)
    }
  }, [lean])

  return ref
}
