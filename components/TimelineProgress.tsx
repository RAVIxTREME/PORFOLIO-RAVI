'use client'

import { useEffect } from 'react'

/** drives --tp (0–1) on the experience timeline so its glowing dot travels down with scroll */
export function TimelineProgress() {
  useEffect(() => {
    const roles = document.querySelector<HTMLElement>('.roles')
    if (!roles) return
    let raf = 0
    const update = () => {
      raf = 0
      const r = roles.getBoundingClientRect()
      // the dot sits level with the middle of the screen as you read
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.5 - r.top) / r.height))
      roles.style.setProperty('--tp', p.toFixed(4))
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', kick, { passive: true })
    window.addEventListener('resize', kick, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', kick)
      window.removeEventListener('resize', kick)
    }
  }, [])
  return null
}
