'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import type { Project } from '@/lib/content'

type Props = { project: Project; index: number; onClose: () => void }

/**
 * Full-screen case study for one project: what it is, how it flows (an
 * animated pipeline of its stages) and what it's built with. Rendered into
 * <body> so the poster's 3D transforms can't trap it.
 */
export function CaseStudy({ project, index, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      prev?.focus?.()
    }
  }, [onClose])

  return createPortal(
    <div className="study-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <article
        className="study"
        role="dialog"
        aria-modal="true"
        aria-labelledby="study-title"
        style={{ '--glow': project.color } as CSSProperties}
      >
        <button ref={closeRef} type="button" className="study-close" onClick={onClose} aria-label="Close case study">
          ×
        </button>
        <header className="study-head">
          <span className="study-idx">Case study {String(index + 1).padStart(2, '0')}</span>
          <h2 id="study-title" className="study-title">
            {project.title}
          </h2>
          <p className="study-tagline">{project.tagline}</p>
        </header>

        <p className="study-desc">{project.description}</p>

        <h3 className="study-label">How it flows</h3>
        <ol className="flow">
          {project.flow.map((step, i) => (
            <li key={step} className="flow-step" style={{ '--i': i } as CSSProperties}>
              <span className="flow-n">{String(i + 1).padStart(2, '0')}</span>
              <span className="flow-name">{step}</span>
            </li>
          ))}
        </ol>

        <h3 className="study-label">Built with</h3>
        <ul className="study-tech">
          {project.tech.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>

        {project.url && (
          <a className="study-link" href={project.url} target="_blank" rel="noreferrer">
            Visit project →
          </a>
        )}
      </article>
    </div>,
    document.body,
  )
}
