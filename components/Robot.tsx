'use client'

import { useEffect, useRef, useState } from 'react'
import { openPalette } from './CommandPalette'

// what it says beside each section's heading
const LINES: Record<string, string> = {
  about: 'beep! that’s my human',
  services: 'here’s how he can help',
  stack: 'his favourite tools',
  work: 'tap a card to flip it',
  now: 'fresh off GitHub',
  experience: 'commit history, basically',
  resume: 'grab the PDF 📄',
  contact: 'say hi! 👋',
}

const W = 96
const H = 92
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/**
 * A helper robot that flies alongside you: on wide screens it perches next to
 * the heading of whichever section you're reading and says something about
 * it; on phones it waits in the corner. Grab it to move it anywhere — it stays
 * put until the next section, then flies on. Click it for the terminal.
 * (An original design, not GitHub's Copilot mascot.)
 */
export function Robot() {
  const ref = useRef<HTMLButtonElement>(null)
  const [line, setLine] = useState('psst — drag me around')

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const eyes = el.querySelector<SVGGElement>('[data-eyes]')
    const sky = document.querySelector<HTMLElement>('.sky')
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let x = window.innerWidth - W - 24
    let y = window.innerHeight - H - 24
    let section = ''
    let parked: { x: number; y: number } | null = null // where it was dropped
    let drag: { dx: number; dy: number; moved: number; sx: number; sy: number } | null = null
    let suppressClick = false
    let raf = 0
    let px = -1
    let py = -1

    // where it wants to be: beside the current section's heading
    const target = () => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      if (parked) return parked
      const corner = { x: vw - W - 16, y: vh - H - 16 }
      if (vw < 900 || !section) return corner
      const title = document.querySelector<HTMLElement>(`#${section} .section-title, #${section} .connect-title`)
      if (!title) return corner
      // measure the heading's text, not its full-width box
      const range = document.createRange()
      range.selectNodeContents(title)
      const r = range.getBoundingClientRect()
      return {
        x: clamp(r.right + 28, 16, vw - W - 16),
        y: clamp(r.top + r.height / 2 - H / 2, 84, vh - H - 16),
      }
    }

    const tick = () => {
      raf = requestAnimationFrame(tick)
      const shown = sky ? sky.getBoundingClientRect().bottom < window.innerHeight * 0.6 : true
      el.classList.toggle('is-shown', shown)
      if (!drag) {
        const t = target()
        const k = reduceMotion ? 1 : 0.09
        const dx = (t.x - x) * k
        x += dx
        y += (t.y - y) * k
        // lean into the direction of travel
        el.style.setProperty('--lean', `${clamp(dx * 1.2, -14, 14).toFixed(1)}deg`)
        el.classList.toggle('is-flying', Math.abs(t.x - x) + Math.abs(t.y - y) > 6)
      }
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
      // the speech bubble faces away from the heading it's perched beside,
      // and otherwise goes on whichever side has room
      const perched = !parked && window.innerWidth >= 900 && !!section
      el.classList.toggle('bubble-right', x < 240 || (perched && x + W + 220 < window.innerWidth))

      // eyes follow the pointer
      if (eyes && px >= 0) {
        const cx = x + W / 2
        const cy = y + H * 0.6
        const a = Math.atan2(py - cy, px - cx)
        const reach = Math.min(1, Math.hypot(px - cx, py - cy) / 300)
        eyes.setAttribute('transform', `translate(${(Math.cos(a) * 4 * reach).toFixed(2)} ${(Math.sin(a) * 3 * reach).toFixed(2)})`)
      }
    }
    raf = requestAnimationFrame(tick)

    // which section is being read
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting || !LINES[e.target.id] || e.target.id === section) continue
          section = e.target.id
          parked = null // a new section: fly to it
          setLine(LINES[section])
          el.classList.toggle('is-night', section === 'contact')
        }
      },
      { rootMargin: '-40% 0px -55% 0px' },
    )
    Object.keys(LINES).forEach((id) => {
      const s = document.getElementById(id)
      if (s) io.observe(s)
    })

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      drag = { dx: e.clientX - x, dy: e.clientY - y, moved: 0, sx: e.clientX, sy: e.clientY }
      el.setPointerCapture(e.pointerId)
      el.classList.add('is-dragging')
    }
    const onMove = (e: PointerEvent) => {
      px = e.clientX
      py = e.clientY
      if (!drag) return
      drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy))
      const nx = clamp(e.clientX - drag.dx, 4, window.innerWidth - W - 4)
      el.style.setProperty('--lean', `${clamp((nx - x) * 2, -18, 18).toFixed(1)}deg`)
      x = nx
      y = clamp(e.clientY - drag.dy, 4, window.innerHeight - H - 4)
    }
    const onUp = (e: PointerEvent) => {
      if (!drag) return
      const wasDrag = drag.moved > 6
      drag = null
      el.classList.remove('is-dragging')
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
      // a click that ended a drag shouldn't open the terminal
      suppressClick = wasDrag
      if (wasDrag) {
        parked = { x, y }
        setLine('i’ll wait here')
      }
    }
    const onClick = () => {
      if (suppressClick) {
        suppressClick = false
        return
      }
      openPalette('terminal')
    }

    // blink every few seconds
    let blinkTimer = 0
    const blink = () => {
      el.classList.add('is-blinking')
      window.setTimeout(() => el.classList.remove('is-blinking'), 140)
      blinkTimer = window.setTimeout(blink, 2500 + Math.random() * 3500)
    }
    if (!reduceMotion) blinkTimer = window.setTimeout(blink, 2000)

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('click', onClick)
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(blinkTimer)
      io.disconnect()
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('click', onClick)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  return (
    <button ref={ref} type="button" className="robot" aria-label="Helper robot — drag it around, or click to open the terminal">
      <span className="robot-bubble" key={line} aria-hidden>
        {line}
      </span>
      <span className="robot-body">
        <svg className="robot-svg" viewBox="0 0 120 116" aria-hidden>
          <defs>
            <radialGradient id="rb-shell" cx="35%" cy="25%" r="85%">
              <stop offset="0" stopColor="#a99bff" />
              <stop offset="0.45" stopColor="#5b47f0" />
              <stop offset="1" stopColor="#2a1c9c" />
            </radialGradient>
            <radialGradient id="rb-ear" cx="40%" cy="35%" r="70%">
              <stop offset="0" stopColor="#8a7bff" />
              <stop offset="1" stopColor="#2f2299" />
            </radialGradient>
            <linearGradient id="rb-glass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3b2fb8" />
              <stop offset="1" stopColor="#120c4a" />
            </linearGradient>
            <linearGradient id="rb-rim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#b4a8ff" />
              <stop offset="1" stopColor="#4434d8" />
            </linearGradient>
            <pattern id="rb-scan" width="4" height="3" patternUnits="userSpaceOnUse">
              <rect width="4" height="1.2" fill="#ffffff" opacity="0.05" />
            </pattern>
            <radialGradient id="rb-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="#5ee7ff" stopOpacity="0.55" />
              <stop offset="1" stopColor="#5ee7ff" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* hover glow underneath */}
          <ellipse className="robot-glow" cx="60" cy="110" rx="34" ry="6" fill="url(#rb-glow)" />

          <g className="robot-head">
            {/* ear pods with red lights */}
            <rect x="2" y="56" width="16" height="30" rx="8" fill="url(#rb-ear)" />
            <rect x="102" y="56" width="16" height="30" rx="8" fill="url(#rb-ear)" />
            <rect x="5" y="64" width="4" height="14" rx="2" className="robot-light" />
            <rect x="111" y="64" width="4" height="14" rx="2" className="robot-light" />

            {/* head shell */}
            <rect x="12" y="34" width="96" height="74" rx="30" fill="url(#rb-shell)" />
            <ellipse cx="42" cy="44" rx="22" ry="6" fill="#fff" opacity="0.28" />

            {/* face screen */}
            <rect x="24" y="50" width="72" height="48" rx="20" fill="#0a0726" />
            <rect x="24" y="50" width="72" height="48" rx="20" fill="url(#rb-scan)" />
            <g data-eyes>
              <g className="robot-eyes">
                <rect x="45" y="62" width="10" height="20" rx="5" className="robot-eye" />
                <rect x="65" y="62" width="10" height="20" rx="5" className="robot-eye" />
              </g>
            </g>
            <path d="M52 90 q8 5 16 0" className="robot-smile" />

            {/* goggles pushed up on top */}
            <g className="robot-goggles">
              <rect x="20" y="8" width="38" height="32" rx="13" fill="url(#rb-rim)" />
              <rect x="62" y="8" width="38" height="32" rx="13" fill="url(#rb-rim)" />
              <rect x="25" y="13" width="28" height="22" rx="9" fill="url(#rb-glass)" />
              <rect x="67" y="13" width="28" height="22" rx="9" fill="url(#rb-glass)" />
              <path d="M30 20 q6 -4 14 -1 M30 25 q5 -3 10 -1" className="robot-glint" />
              <path d="M72 20 q6 -4 14 -1 M72 25 q5 -3 10 -1" className="robot-glint" />
              <rect x="55" y="18" width="10" height="8" rx="3" fill="#4434d8" />
            </g>
          </g>
        </svg>
      </span>
    </button>
  )
}
