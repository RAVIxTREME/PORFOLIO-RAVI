'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/**
 * Shrinks the A4 résumé to fit narrow screens, like a PDF viewer. CSS scaling
 * doesn't shrink the space a box takes up, so this measures the page and sets
 * the wrapper to the scaled height (no gap underneath).
 */
export function ResumeFit({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const o = outer.current
    const i = inner.current
    if (!o || !i) return
    const fit = () => {
      const s = Math.min(1, o.clientWidth / i.offsetWidth)
      i.style.scale = s < 1 ? String(s) : ''
      o.style.height = s < 1 ? `${i.offsetHeight * s}px` : ''
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(o)
    ro.observe(i)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={outer} className="resume-fit">
      <div ref={inner} className="resume-fit-inner">
        {children}
      </div>
    </div>
  )
}
