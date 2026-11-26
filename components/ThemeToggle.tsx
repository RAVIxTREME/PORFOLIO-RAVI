'use client'

import { useSyncExternalStore } from 'react'
import { getTheme, setTheme } from '@/lib/theme'

// the source of truth is <html data-theme>, set by the inline head script
const subscribe = (onChange: () => void) => {
  const mo = new MutationObserver(onChange)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => mo.disconnect()
}
const getServerTheme = () => null

/**
 * Sun/moon switch for the sections below the sky. Starts light; remembers the
 * visitor's choice once they flip it.
 */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getTheme, getServerTheme)

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => setTheme()}
      aria-label="Dark mode"
      aria-pressed={theme === null ? undefined : theme === 'dark'}
    >
      <svg className="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="12" r="4.2" fill="currentColor" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
      </svg>
      <svg className="icon-moon" viewBox="0 0 24 24" aria-hidden>
        <path fill="currentColor" d="M20.2 14.6A8.5 8.5 0 0 1 9.4 3.8a8.5 8.5 0 1 0 10.8 10.8Z" />
      </svg>
    </button>
  )
}
