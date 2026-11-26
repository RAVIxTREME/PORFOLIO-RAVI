'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import type { Project } from '@/lib/content'
import { useSpringDrag } from '@/lib/useSpringDrag'
import { CaseStudy } from './CaseStudy'

type Props = {
  project: Project
  index: number
  tilt: number
}

/**
 * A project poster you can play with: it leans toward the cursor with a moving
 * glare, can be picked up and thrown (it springs back), and flips on tap to
 * show the full write-up.
 */
export function PosterCard({ project, index, tilt }: Props) {
  const [flipped, setFlipped] = useState(false)
  const [study, setStudy] = useState(false)
  const ref = useSpringDrag<HTMLElement>({ onTap: () => setFlipped((f) => !f) })
  const bodyRef = useRef<HTMLDivElement>(null)

  // 3D lean + glare toward the cursor (mouse only; touch just drags and taps)
  useEffect(() => {
    const el = ref.current
    const body = bodyRef.current
    if (!el || !body || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let raf = 0
    let px = 0.5, py = 0.5
    const apply = () => {
      body.style.setProperty('--rx', `${((0.5 - py) * 14).toFixed(2)}deg`)
      body.style.setProperty('--ry', `${((px - 0.5) * 16).toFixed(2)}deg`)
      body.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`)
      body.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`)
      raf = 0
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const r = el.getBoundingClientRect()
      px = (e.clientX - r.left) / r.width
      py = (e.clientY - r.top) / r.height
      if (!raf) raf = requestAnimationFrame(apply)
    }
    const onLeave = () => {
      cancelAnimationFrame(raf)
      raf = 0
      body.style.setProperty('--rx', '0deg')
      body.style.setProperty('--ry', '0deg')
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [ref])

  const onKey = (e: KeyboardEvent) => {
    // keys on the case-study button belong to that button
    if (e.target !== e.currentTarget) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setFlipped((f) => !f)
    }
  }

  const num = String(index + 1).padStart(2, '0')
  const closeStudy = useCallback(() => setStudy(false), [])

  return (
    <>
      <article
        ref={ref}
        className="poster reveal"
        style={{ '--glow': project.color, '--tilt': `${tilt}deg` } as CSSProperties}
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={`${project.title} — press to flip for details`}
        onKeyDown={onKey}
      >
        <div className="poster-body" ref={bodyRef}>
          <div className={`poster-flip${flipped ? ' is-flipped' : ''}`}>
            <div className="poster-face poster-front">
              <span className="poster-art" data-mark={project.title.slice(0, 2)} aria-hidden />
              <span className="poster-glare" aria-hidden />
              <span className="poster-idx">{num}</span>
              <div>
                <h3 className="poster-title">{project.title}</h3>
                <p className="poster-tagline">{project.tagline}</p>
                <ul className="poster-meta">
                  {project.tech.slice(0, 3).map((t, j) => (
                    <li key={t}>
                      {j === 0 && <i />}
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="poster-face poster-back" aria-hidden={!flipped}>
              <span className="poster-idx">{num} / about</span>
              <div>
                <h3 className="poster-title poster-title--sm">{project.title}</h3>
                <p className="poster-desc">{project.description}</p>
                <ul className="poster-chips">
                  {project.tech.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="poster-link"
                  tabIndex={flipped ? 0 : -1}
                  onClick={(e) => {
                    e.stopPropagation()
                    setStudy(true)
                  }}
                >
                  Read the case study →
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
      {study && <CaseStudy project={project} index={index} onClose={closeStudy} />}
    </>
  )
}
