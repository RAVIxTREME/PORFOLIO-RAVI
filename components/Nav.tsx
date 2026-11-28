'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { content } from '@/lib/content'
import { openPalette } from './CommandPalette'
import { ThemeToggle } from './ThemeToggle'

const LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Stack', href: '#stack' },
  { label: 'Work', href: '#work' },
  { label: 'Now', href: '#now' },
  { label: 'Experience', href: '#experience' },
  { label: 'Contact', href: '#contact' },
]

export function Nav() {
  const [mode, setMode] = useState<'sky' | 'solid' | 'night'>('sky')

  useEffect(() => {
    // light bar once the sky scene has scrolled out from under it, dark bar
    // again over the night-time contact section
    const sky = document.querySelector<HTMLElement>('.sky')
    const contact = document.getElementById('contact')
    const onScroll = () => {
      const edge = sky ? sky.offsetTop + sky.offsetHeight - 72 : 0
      if (contact && contact.getBoundingClientRect().top < 72) setMode('night')
      else setMode(window.scrollY > edge ? 'solid' : 'sky')
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <header className={`nav intro${mode === 'sky' ? '' : ` nav--${mode}`}`}>
      <a className="nav-logo" href="#">
        {content.firstName}
        <span>.</span>
      </a>
      <nav className="nav-links" aria-label="Sections">
        {LINKS.map((l) => (
          <a key={l.href} href={l.href}>
            {l.label}
          </a>
        ))}
      </nav>
      <div className="nav-end">
        <button type="button" className="nav-k" onClick={() => openPalette()} aria-label="Open command palette">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.5 4.5" />
          </svg>
          <kbd>Search</kbd>
        </button>
        <ThemeToggle />
        <Link className="nav-cta" href="/resume">
          Resume
        </Link>
      </div>
    </header>
  )
}
