'use client'

import { useEffect, useRef } from 'react'

/** a pair of cartoon eyes whose pupils follow the cursor, and blink now and then */
export function Eyes({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    let mx = 0
    let my = 0
    const update = () => {
      raf = 0
      el.querySelectorAll<HTMLElement>('.eye').forEach((eye) => {
        const r = eye.getBoundingClientRect()
        const dx = mx - (r.left + r.width / 2)
        const dy = my - (r.top + r.height / 2)
        const a = Math.atan2(dy, dx)
        const d = Math.min(1, Math.hypot(dx, dy) / 260)
        const reach = r.width * 0.24 * d
        eye.style.setProperty('--px', `${(Math.cos(a) * reach).toFixed(1)}px`)
        eye.style.setProperty('--py', `${(Math.sin(a) * reach).toFixed(1)}px`)
      })
    }
    const onMove = (e: PointerEvent) => {
      mx = e.clientX
      my = e.clientY
      if (!raf) raf = requestAnimationFrame(update)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  return (
    <div ref={ref} className={`eyes ${className ?? ''}`} aria-hidden>
      <span className="eye" />
      <span className="eye" />
    </div>
  )
}
