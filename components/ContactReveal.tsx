'use client'

import { useEffect } from 'react'

/**
 * Night spreads into the contact section as a circle growing out of its moon.
 * Drives --reveal (0–1) on #contact; CSS defaults it to 1, so without JS the
 * section is simply there.
 */
export function ContactReveal() {
  useEffect(() => {
    const el = document.getElementById('contact')
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const update = () => {
      raf = 0
      const top = el.getBoundingClientRect().top
      const vh = window.innerHeight
      // starts as the section enters, full once its top is a fifth down the screen
      const p = Math.min(1, Math.max(0, (vh - top) / (vh * 0.8)))
      el.style.setProperty('--reveal', (p * p * (3 - 2 * p)).toFixed(4))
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
