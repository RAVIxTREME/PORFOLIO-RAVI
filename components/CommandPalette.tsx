'use client'

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useRouter } from 'next/navigation'
import { content } from '@/lib/content'
import { getTheme, setTheme } from '@/lib/theme'

/** other components open the palette (or terminal) by dispatching this event */
export const PALETTE_EVENT = 'palette:open'
export const openPalette = (mode: Mode = 'palette') =>
  window.dispatchEvent(new CustomEvent(PALETTE_EVENT, { detail: mode }))

type Mode = 'palette' | 'terminal'
type Action = { id: string; label: string; hint: string; group: string; keywords?: string; run: () => void }
type Line = { kind: 'in' | 'out' | 'err'; text: string }

const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

// where focus was before the dialog opened, so closing can hand it back
let lastFocus: HTMLElement | null = null

const BANNER: Line[] = [
  { kind: 'out', text: `ravi@portfolio — zsh` },
  { kind: 'out', text: `type 'help' to see what I can do. 'exit' or Esc to leave.` },
]

/**
 * ⌘K / Ctrl+K command palette, plus a fake terminal (press ` or ~, or pick it
 * from the palette). Both live in one dialog so focus handling stays simple.
 */
export function CommandPalette() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<Mode>('palette')
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [lines, setLines] = useState<Line[]>(BANNER)
  const [history, setHistory] = useState<string[]>([])
  const [histIdx, setHistIdx] = useState(-1)
  const [toast, setToast] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const logRef = useRef<HTMLDivElement>(null)

  const close = () => {
    setOpen(false)
    lastFocus?.focus?.()
  }

  const show = (m: Mode) => {
    lastFocus = document.activeElement as HTMLElement | null
    setMode(m)
    setQuery('')
    setActive(0)
    setOpen(true)
  }

  const flash = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(''), 1800)
  }

  const actions: Action[] = useMemo(
    () => [
      ...['about', 'services', 'stack', 'work', 'now', 'experience', 'resume', 'contact'].map((id) => ({
        id: `go-${id}`,
        label: `Go to ${id[0].toUpperCase()}${id.slice(1)}`,
        hint: 'jump',
        group: 'Navigate',
        run: () => scrollToId(id),
      })),
      { id: 'top', label: 'Back to the sky', hint: 'jump', group: 'Navigate', keywords: 'top hero sunrise', run: () => scrollToId('top') },
      {
        id: 'email',
        label: 'Copy email address',
        hint: content.email,
        group: 'Contact',
        keywords: 'mail hire',
        run: async () => flash((await copy(content.email)) ? 'Email copied' : content.email),
      },
      { id: 'cv', label: 'Open résumé', hint: '/resume', group: 'Contact', keywords: 'cv resume pdf', run: () => router.push('/resume') },
      { id: 'mail', label: 'Write me an email', hint: 'opens mail', group: 'Contact', keywords: 'hire', run: () => (window.location.href = `mailto:${content.email}`) },
      ...content.links.map((l) => ({
        id: `link-${l.label}`,
        label: `Open ${l.label}`,
        hint: new URL(l.href).hostname,
        group: 'Contact',
        run: () => window.open(l.href, '_blank', 'noopener'),
      })),
      { id: 'theme', label: 'Toggle dark mode', hint: 'theme', group: 'Settings', keywords: 'light night', run: () => setTheme() },
      { id: 'term', label: 'Open terminal', hint: '`', group: 'Fun', keywords: 'shell console hacker', run: () => show('terminal') },
    ],
    [router],
  )

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return actions
    return actions.filter((a) => `${a.label} ${a.keywords ?? ''} ${a.group}`.toLowerCase().includes(q))
  }, [actions, query])

  // global shortcuts
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.('input, textarea, [contenteditable="true"]')
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (open && mode === 'palette') close()
        else show('palette')
      } else if (!typing && !open && (e.key === '`' || e.key === '~')) {
        e.preventDefault()
        show('terminal')
      }
    }
    const onOpen = (e: Event) => show(((e as CustomEvent).detail as Mode) ?? 'palette')
    window.addEventListener('keydown', onKey)
    window.addEventListener(PALETTE_EVENT, onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(PALETTE_EVENT, onOpen)
    }
  }, [open, mode])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open, mode])

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight })
  }, [lines])

  const runCommand = (raw: string) => {
    const cmd = raw.trim()
    const out: Line[] = [{ kind: 'in', text: cmd }]
    const say = (...t: string[]) => t.forEach((text) => out.push({ kind: 'out', text }))
    const [name, ...args] = cmd.split(/\s+/)
    const arg = args.join(' ')

    switch (name.toLowerCase()) {
      case '':
        break
      case 'help':
        say(
          'whoami        who is this guy',
          'ls            list sections',
          'ls projects   things I have built',
          'cat <file>    about.txt · stack.txt · experience.txt',
          'open <name>   github · linkedin · leetcode',
          'contact       how to reach me',
          'ping ravi    check if I am around',
          'theme         toggle dark mode',
          'date          current time in Nashik',
          'clear · exit',
        )
        break
      case 'whoami':
        say(`${content.name} — ${content.role}`, content.tagline, `based in ${content.location}, from ${content.hometown}`)
        break
      case 'ls':
        if (arg === 'projects' || arg === 'work') content.projects.forEach((p, i) => say(`${String(i + 1).padStart(2, '0')}  ${p.title.padEnd(30)} ${p.tagline}`))
        else say('about.txt   stack.txt   experience.txt   projects/   contact.sh')
        break
      case 'cat':
        if (/about/.test(arg)) say(content.bio)
        else if (/stack/.test(arg)) say(content.stack.map((s) => s.name).join(' · '))
        else if (/exp/.test(arg)) content.experience.forEach((r) => say(`${r.period.padEnd(20)} ${r.title} @ ${r.company}`))
        else if (/resume|cv/.test(arg)) {
          say('opening /resume …')
          window.setTimeout(() => router.push('/resume'), 400)
        }
        else out.push({ kind: 'err', text: `cat: ${arg || '(nothing)'}: No such file` })
        break
      case 'cd':
        if (arg && document.getElementById(arg.replace(/\W/g, ''))) {
          scrollToId(arg.replace(/\W/g, ''))
          say(`→ ${arg}`)
        } else out.push({ kind: 'err', text: `cd: no such section: ${arg}` })
        break
      case 'open': {
        const link = content.links.find((l) => l.label.toLowerCase() === arg.toLowerCase())
        if (link) {
          window.open(link.href, '_blank', 'noopener')
          say(`opening ${link.href}`)
        } else out.push({ kind: 'err', text: `open: try github, linkedin or leetcode` })
        break
      }
      case 'contact':
      case './contact.sh':
        say(`email     ${content.email}`, ...content.links.map((l) => `${l.label.toLowerCase().padEnd(9)} ${l.href}`))
        break
      case 'ping':
        say(
          `PING ${arg || 'ravi'} (nashik.in): 56 data bytes`,
          '64 bytes: icmp_seq=0 ttl=64 time=0.42 ms — online',
          '64 bytes: icmp_seq=1 ttl=64 time=0.39 ms — probably coding',
          `--- reply guaranteed within a day: ${content.email}`,
        )
        break
      case 'sudo':
        if (/hire/.test(arg)) {
          say('[sudo] password for recruiter: ********', '✔ access granted. drafting an email…')
          window.setTimeout(() => (window.location.href = `mailto:${content.email}?subject=Let's%20work%20together`), 900)
        } else out.push({ kind: 'err', text: 'nice try. (hint: sudo hire ravi)' })
        break
      case 'theme':
        setTheme()
        say(`theme → ${getTheme() === 'dark' ? 'light' : 'dark'}`)
        break
      case 'date':
        say(new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'full', timeStyle: 'medium' }) + ' IST')
        break
      case 'echo':
        say(arg)
        break
      case 'rm':
        out.push({ kind: 'err', text: 'rm: permission denied (this portfolio is load-bearing)' })
        break
      case 'clear':
        setLines([])
        return
      case 'exit':
      case 'quit':
        close()
        return
      default:
        out.push({ kind: 'err', text: `zsh: command not found: ${name}. try 'help'` })
    }
    setLines((l) => [...l, ...out])
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
      return
    }
    if (mode === 'palette') {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActive((a) => Math.min(results.length - 1, a + 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActive((a) => Math.max(0, a - 1))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        const a = results[active]
        if (!a) return
        if (a.id !== 'term') close()
        a.run()
      }
      return
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      runCommand(query)
      if (query.trim()) setHistory((h) => [query, ...h].slice(0, 30))
      setHistIdx(-1)
      setQuery('')
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const i = Math.min(history.length - 1, histIdx + 1)
      if (i >= 0) {
        setHistIdx(i)
        setQuery(history[i])
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      const i = histIdx - 1
      setHistIdx(i)
      setQuery(i >= 0 ? history[i] : '')
    }
  }

  let lastGroup = ''

  return (
    <>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      {open && (
        <div className="palette-backdrop" onPointerDown={(e) => e.target === e.currentTarget && close()}>
          <div className={`palette palette--${mode}`} role="dialog" aria-modal="true" aria-label={mode === 'terminal' ? 'Terminal' : 'Command palette'}>
            {mode === 'palette' ? (
              <>
                <div className="palette-search">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="m16 16 4.5 4.5" />
                  </svg>
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      setActive(0)
                    }}
                    onKeyDown={onKeyDown}
                    placeholder="Type a command or search…"
                    aria-label="Search commands"
                    aria-controls="palette-list"
                    aria-activedescendant={results[active] ? `pa-${results[active].id}` : undefined}
                    role="combobox"
                    aria-expanded="true"
                  />
                  <kbd>esc</kbd>
                </div>
                <ul className="palette-list" id="palette-list" role="listbox">
                  {results.length === 0 && <li className="palette-empty">No matches. Try “email” or “terminal”.</li>}
                  {results.map((a, i) => {
                    const header = a.group !== lastGroup ? a.group : null
                    lastGroup = a.group
                    return (
                      <li key={a.id} role="presentation">
                        {header && <p className="palette-group">{header}</p>}
                        <button
                          type="button"
                          id={`pa-${a.id}`}
                          role="option"
                          aria-selected={i === active}
                          className={`palette-item${i === active ? ' is-active' : ''}`}
                          onPointerMove={() => setActive(i)}
                          onClick={() => {
                            if (a.id !== 'term') close()
                            a.run()
                          }}
                        >
                          <span>{a.label}</span>
                          <span className="palette-hint">{a.hint}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
                <p className="palette-foot">
                  <span>
                    <kbd>↑</kbd>
                    <kbd>↓</kbd> navigate
                  </span>
                  <span>
                    <kbd>↵</kbd> run
                  </span>
                  <span>
                    <kbd>`</kbd> terminal
                  </span>
                </p>
              </>
            ) : (
              <>
                <div className="term-bar">
                  <span className="term-dots" aria-hidden>
                    <i />
                    <i />
                    <i />
                  </span>
                  <span>ravi@portfolio: ~</span>
                  <button type="button" className="term-close" onClick={close} aria-label="Close terminal">
                    ×
                  </button>
                </div>
                <div className="term-log" ref={logRef} onClick={() => inputRef.current?.focus()} aria-live="polite">
                  {lines.map((l, i) => (
                    <p key={i} className={`term-line term-line--${l.kind}`}>
                      {l.kind === 'in' && <span className="term-prompt">➜ ~ </span>}
                      {l.text}
                    </p>
                  ))}
                  <label className="term-input">
                    <span className="term-prompt">➜ ~ </span>
                    <input
                      ref={inputRef}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={onKeyDown}
                      spellCheck={false}
                      autoCapitalize="off"
                      autoComplete="off"
                      aria-label="Terminal input"
                    />
                  </label>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
