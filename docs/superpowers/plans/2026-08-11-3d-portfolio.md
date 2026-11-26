# 3D Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal portfolio as an orbitable 3D isometric desk scene whose objects open About, Projects, and Contact, with a server-rendered HTML layer that works when 3D does not.

**Architecture:** One `<Canvas>` mounted once and never unmounted, wrapped in a client-only dynamic import because three.js touches `window` at import time. All shared state lives in a Zustand store driving a four-phase machine (`loading → gate → idle → focused`). Navigation buttons and 3D hotspots dispatch the same action, so the site is fully operable by keyboard. A server-rendered HTML fallback carries all content for crawlers, screen readers, and WebGL-less devices; it is built first and 3D is layered on top.

**Tech Stack:** Next.js 15 (App Router) · React 19 · TypeScript · @react-three/fiber · @react-three/drei · @react-three/postprocessing · zustand · gsap · zod · Tailwind CSS · Vitest · Playwright · Lighthouse CI

## Global Constraints

- Spec: `docs/superpowers/specs/2026-08-11-3d-portfolio-design.md`
- `dynamic(..., { ssr: false })` is illegal in a Server Component in the App Router. Only `components/Experience.tsx` performs that import, and it carries `'use client'`.
- The `<Canvas>` mounts exactly once and is never conditionally unmounted after the `loading` phase.
- Shared state goes through the Zustand store. Never React Context — Context re-renders the whole tree inside the render loop.
- `<Canvas frameloop="demand">`. Any custom animation must call `invalidate()` or the frame will not render.
- Asset budget, enforced by Lighthouse CI in Task 15: total GLB ≤ 3 MB, textures ≤ 2048², HDRI ≤ 2K, draw calls ≤ 60, time-to-interactive ≤ 4 s on 4G.
- `prefers-reduced-motion` is honored: camera flights become instant cuts, pulses stop, loader fade is skipped.
- All 3D model paths point at `desk-transformed.glb`, never the raw export. Raw sources live in `assets/`, outside `public/`.
- No pixel-diff tests against a 3D render.
- Every task ends with a commit.

---

### Task 1: Scaffold project and test tooling

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `app/layout.tsx`, `app/page.tsx`, `app/globals.css` (via CLI)
- Create: `vitest.config.ts`
- Create: `lib/version.ts`
- Test: `lib/version.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces: a working `npm test` command; path alias `@/*` resolving to the project root

- [ ] **Step 1: Scaffold Next.js into the existing folder**

The folder already contains `.git` and `docs/`. Scaffold in place:

```bash
npx create-next-app@latest . --typescript --tailwind --app --eslint --no-src-dir --import-alias "@/*" --turbopack --yes
```

If the CLI refuses because the directory is non-empty, it is safe to proceed — answer yes to continue. Do not delete `docs/` or `.git/`.

- [ ] **Step 2: Install runtime and test dependencies**

```bash
npm install three @react-three/fiber @react-three/drei @react-three/postprocessing zustand gsap zod
npm install -D @types/three vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

- [ ] **Step 3: Create the Vitest config**

Create `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['**/*.test.{ts,tsx}'],
    exclude: ['node_modules', '.next', 'e2e'],
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
})
```

- [ ] **Step 4: Add the test script**

In `package.json`, add to `"scripts"`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Write the failing test**

Create `lib/version.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { APP_NAME } from './version'

describe('version', () => {
  it('exposes the app name', () => {
    expect(APP_NAME).toBe('portfolio-3d')
  })
})
```

- [ ] **Step 6: Run it and confirm it fails**

Run: `npm test`
Expected: FAIL — cannot resolve `./version`.

- [ ] **Step 7: Write the minimal implementation**

Create `lib/version.ts`:

```ts
export const APP_NAME = 'portfolio-3d'
```

- [ ] **Step 8: Run it and confirm it passes**

Run: `npm test`
Expected: PASS, 1 test.

- [ ] **Step 9: Confirm the dev server boots**

Run: `npm run dev`
Expected: server starts, `http://localhost:3000` renders the Next.js starter page. Stop the server.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app with Vitest"
```

---

### Task 2: Content model and validation

**Files:**
- Create: `lib/content.ts`
- Test: `lib/content.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces:
  - `type SectionId = 'about' | 'projects' | 'contact'`
  - `interface Project { slug: string; title: string; description: string; tech: string[]; url?: string; repo?: string; thumbnail: string }`
  - `interface SiteContent { name: string; role: string; bio: string; email: string; links: { label: string; href: string }[]; projects: Project[] }`
  - `const content: SiteContent`
  - `function validateContent(input: unknown): SiteContent` — throws `ZodError` on invalid input

- [ ] **Step 1: Write the failing test**

Create `lib/content.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { content, validateContent } from './content'

describe('content', () => {
  it('validates the shipped content', () => {
    expect(() => validateContent(content)).not.toThrow()
  })

  it('requires every project to have a unique slug', () => {
    const slugs = content.projects.map((p) => p.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
  })

  it('rejects a project with an empty title', () => {
    const bad = { ...content, projects: [{ ...content.projects[0], title: '' }] }
    expect(() => validateContent(bad)).toThrow()
  })

  it('rejects a malformed email', () => {
    const bad = { ...content, email: 'not-an-email' }
    expect(() => validateContent(bad)).toThrow()
  })

  it('rejects a project whose url is not a URL', () => {
    const bad = { ...content, projects: [{ ...content.projects[0], url: 'nope' }] }
    expect(() => validateContent(bad)).toThrow()
  })
})
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run lib/content.test.ts`
Expected: FAIL — cannot resolve `./content`.

- [ ] **Step 3: Write the implementation**

Create `lib/content.ts`. The placeholder values below are the owner's to replace; the *structure* is what this task delivers.

```ts
import { z } from 'zod'

export type SectionId = 'about' | 'projects' | 'contact'

export const SECTION_IDS: SectionId[] = ['about', 'projects', 'contact']

const projectSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  tech: z.array(z.string().min(1)),
  url: z.string().url().optional(),
  repo: z.string().url().optional(),
  thumbnail: z.string().min(1),
})

const siteContentSchema = z.object({
  name: z.string().min(1),
  role: z.string().min(1),
  bio: z.string().min(1),
  email: z.string().email(),
  links: z.array(z.object({ label: z.string().min(1), href: z.string().url() })),
  projects: z.array(projectSchema).min(1),
})

export type Project = z.infer<typeof projectSchema>
export type SiteContent = z.infer<typeof siteContentSchema>

export function validateContent(input: unknown): SiteContent {
  return siteContentSchema.parse(input)
}

export const content: SiteContent = {
  name: 'Your Name',
  role: 'Developer',
  bio: 'Replace this with two or three sentences about who you are and what you build.',
  email: 'you@example.com',
  links: [
    { label: 'GitHub', href: 'https://github.com/yourname' },
    { label: 'LinkedIn', href: 'https://linkedin.com/in/yourname' },
  ],
  projects: [
    {
      slug: 'first-project',
      title: 'First Project',
      description: 'What it does and why it was interesting to build.',
      tech: ['TypeScript', 'Next.js'],
      url: 'https://example.com',
      thumbnail: '/projects/first-project.jpg',
    },
  ],
}
```

- [ ] **Step 4: Run it and confirm it passes**

Run: `npx vitest run lib/content.test.ts`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add lib/content.ts lib/content.test.ts
git commit -m "feat: add validated content model"
```

---

### Task 3: Server-rendered HTML fallback layer

Built before any 3D. This carries SEO, screen-reader content, and the no-WebGL path.

**Files:**
- Create: `components/ui/Fallback.tsx`
- Modify: `app/page.tsx` (replace scaffold contents entirely)
- Modify: `app/layout.tsx` (replace metadata)
- Test: `components/ui/Fallback.test.tsx`

**Interfaces:**
- Consumes: `content`, `Project` from `@/lib/content`
- Produces: `<Fallback />` — a server component rendering all site content as semantic HTML

- [ ] **Step 1: Write the failing test**

Create `components/ui/Fallback.test.tsx`:

```tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import Fallback from './Fallback'
import { content } from '@/lib/content'

describe('Fallback', () => {
  it('renders the owner name as a heading', () => {
    render(<Fallback />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(content.name)
  })

  it('renders every project title', () => {
    render(<Fallback />)
    for (const project of content.projects) {
      expect(screen.getByText(project.title)).toBeInTheDocument()
    }
  })

  it('renders a mailto link for the email', () => {
    render(<Fallback />)
    expect(screen.getByRole('link', { name: content.email }))
      .toHaveAttribute('href', `mailto:${content.email}`)
  })

  it('renders all three landmark sections', () => {
    render(<Fallback />)
    for (const id of ['about', 'projects', 'contact']) {
      expect(document.getElementById(id)).not.toBeNull()
    }
  })
})
```

- [ ] **Step 2: Add the jest-dom matchers**

Create `vitest.setup.ts`:

```ts
import '@testing-library/jest-dom/vitest'
```

Add to `vitest.config.ts` inside `test`:

```ts
setupFiles: ['./vitest.setup.ts'],
```

- [ ] **Step 3: Run it and confirm it fails**

Run: `npx vitest run components/ui/Fallback.test.tsx`
Expected: FAIL — cannot resolve `./Fallback`.

- [ ] **Step 4: Write the implementation**

Create `components/ui/Fallback.tsx`. No `'use client'` — this must render on the server.

```tsx
import { content } from '@/lib/content'

export default function Fallback() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16 text-neutral-200">
      <header>
        <h1 className="text-3xl font-semibold">{content.name}</h1>
        <p className="mt-1 text-neutral-400">{content.role}</p>
      </header>

      <section id="about" className="mt-12">
        <h2 className="text-xl font-medium">About</h2>
        <p className="mt-3 leading-relaxed">{content.bio}</p>
      </section>

      <section id="projects" className="mt-12">
        <h2 className="text-xl font-medium">Projects</h2>
        <ul className="mt-4 space-y-6">
          {content.projects.map((project) => (
            <li key={project.slug}>
              <h3 className="font-medium">{project.title}</h3>
              <p className="mt-1 text-neutral-400">{project.description}</p>
              <p className="mt-1 text-sm text-neutral-500">{project.tech.join(' · ')}</p>
              {project.url && (
                <a className="mt-1 inline-block underline" href={project.url}>
                  Visit {project.title}
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section id="contact" className="mt-12">
        <h2 className="text-xl font-medium">Contact</h2>
        <p className="mt-3">
          <a className="underline" href={`mailto:${content.email}`}>
            {content.email}
          </a>
        </p>
        <ul className="mt-3 flex gap-4">
          {content.links.map((link) => (
            <li key={link.href}>
              <a className="underline" href={link.href}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
```

- [ ] **Step 5: Run it and confirm it passes**

Run: `npx vitest run components/ui/Fallback.test.tsx`
Expected: PASS, 4 tests.

- [ ] **Step 6: Wire it into the page**

Replace the entire contents of `app/page.tsx`:

```tsx
import Fallback from '@/components/ui/Fallback'

export default function Home() {
  return (
    <main>
      <Fallback />
    </main>
  )
}
```

Replace the `metadata` export in `app/layout.tsx`:

```tsx
import { content } from '@/lib/content'

export const metadata = {
  title: `${content.name} — ${content.role}`,
  description: content.bio,
}
```

- [ ] **Step 7: Verify server-rendered HTML actually contains the content**

```bash
npm run build && npm run start &
sleep 5
curl -s http://localhost:3000 | grep -c "First Project"
```

Expected: a count of at least 1. This proves the content is in the server response, which is the whole point of this task. Stop the server.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add server-rendered HTML content fallback"
```

---

### Task 4: Device tier detection

**Files:**
- Create: `lib/quality.ts`
- Test: `lib/quality.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces:
  - `type Tier = 'high' | 'medium' | 'low'`
  - `interface DeviceSignals { cores: number; coarsePointer: boolean; viewportWidth: number; devicePixelRatio: number }`
  - `function resolveTier(signals: DeviceSignals): Tier` — pure
  - `function readSignals(): DeviceSignals` — reads `window`/`navigator`
  - `interface QualitySettings { dpr: number | [number, number]; shadows: boolean; bloom: boolean; vignette: boolean; antialias: boolean; hdri: string; pan: boolean; zoom: boolean }`
  - `const TIER_SETTINGS: Record<Tier, QualitySettings>`

- [ ] **Step 1: Write the failing test**

Create `lib/quality.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { resolveTier, TIER_SETTINGS, type DeviceSignals } from './quality'

const base: DeviceSignals = {
  cores: 8,
  coarsePointer: false,
  viewportWidth: 1920,
  devicePixelRatio: 1,
}

describe('resolveTier', () => {
  it('returns high for a desktop with many cores', () => {
    expect(resolveTier(base)).toBe('high')
  })

  it('returns low for a phone: coarse pointer and few cores', () => {
    expect(resolveTier({ ...base, coarsePointer: true, cores: 4, viewportWidth: 390 }))
      .toBe('low')
  })

  it('returns low for a coarse-pointer device with a narrow viewport', () => {
    expect(resolveTier({ ...base, coarsePointer: true, viewportWidth: 390 }))
      .toBe('low')
  })

  it('returns medium for a tablet: coarse pointer, wide viewport, many cores', () => {
    expect(resolveTier({ ...base, coarsePointer: true, viewportWidth: 1024 }))
      .toBe('medium')
  })

  it('returns medium for a weak desktop with four cores', () => {
    expect(resolveTier({ ...base, cores: 4 })).toBe('medium')
  })

  it('returns medium for a small desktop window', () => {
    expect(resolveTier({ ...base, viewportWidth: 1100 })).toBe('medium')
  })
})

describe('TIER_SETTINGS', () => {
  it('defines settings for every tier', () => {
    expect(Object.keys(TIER_SETTINGS).sort()).toEqual(['high', 'low', 'medium'])
  })

  it('disables post-processing on low', () => {
    expect(TIER_SETTINGS.low.bloom).toBe(false)
    expect(TIER_SETTINGS.low.vignette).toBe(false)
  })

  it('only enables real-time shadows on high', () => {
    expect(TIER_SETTINGS.high.shadows).toBe(true)
    expect(TIER_SETTINGS.medium.shadows).toBe(false)
    expect(TIER_SETTINGS.low.shadows).toBe(false)
  })

  it('only allows pan on high and disables zoom on low', () => {
    expect(TIER_SETTINGS.high.pan).toBe(true)
    expect(TIER_SETTINGS.medium.pan).toBe(false)
    expect(TIER_SETTINGS.low.zoom).toBe(false)
  })

  it('uses the 2K HDRI only on high', () => {
    expect(TIER_SETTINGS.high.hdri).toBe('/hdri/studio-2k.hdr')
    expect(TIER_SETTINGS.medium.hdri).toBe('/hdri/studio-1k.hdr')
    expect(TIER_SETTINGS.low.hdri).toBe('/hdri/studio-1k.hdr')
  })
})
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run lib/quality.test.ts`
Expected: FAIL — cannot resolve `./quality`.

- [ ] **Step 3: Write the implementation**

Create `lib/quality.ts`:

```ts
export type Tier = 'high' | 'medium' | 'low'

export interface DeviceSignals {
  cores: number
  coarsePointer: boolean
  viewportWidth: number
  devicePixelRatio: number
}

export interface QualitySettings {
  dpr: number | [number, number]
  shadows: boolean
  bloom: boolean
  vignette: boolean
  antialias: boolean
  hdri: string
  pan: boolean
  zoom: boolean
}

/**
 * Pure tier resolution. Ordering matters: touch devices are classified
 * first, because a coarse pointer is the strongest available signal that
 * we are on mobile hardware regardless of reported core count.
 */
export function resolveTier(s: DeviceSignals): Tier {
  if (s.coarsePointer) {
    return s.cores <= 4 || s.viewportWidth < 768 ? 'low' : 'medium'
  }
  if (s.cores <= 4) return 'medium'
  if (s.viewportWidth < 1280) return 'medium'
  return 'high'
}

export function readSignals(): DeviceSignals {
  return {
    cores: navigator.hardwareConcurrency ?? 4,
    coarsePointer: window.matchMedia('(pointer: coarse)').matches,
    viewportWidth: window.innerWidth,
    devicePixelRatio: window.devicePixelRatio ?? 1,
  }
}

export const TIER_SETTINGS: Record<Tier, QualitySettings> = {
  high: {
    dpr: [1, 2],
    shadows: true,
    bloom: true,
    vignette: true,
    antialias: true,
    hdri: '/hdri/studio-2k.hdr',
    pan: true,
    zoom: true,
  },
  medium: {
    dpr: [1, 1.5],
    shadows: false,
    bloom: false,
    vignette: true,
    antialias: true,
    hdri: '/hdri/studio-1k.hdr',
    pan: false,
    zoom: true,
  },
  low: {
    dpr: 1,
    shadows: false,
    bloom: false,
    vignette: false,
    antialias: false,
    hdri: '/hdri/studio-1k.hdr',
    pan: false,
    zoom: false,
  },
}
```

- [ ] **Step 4: Run it and confirm it passes**

Run: `npx vitest run lib/quality.test.ts`
Expected: PASS, 11 tests.

- [ ] **Step 5: Commit**

```bash
git add lib/quality.ts lib/quality.test.ts
git commit -m "feat: add device tier detection"
```

---

### Task 5: Phase state machine store

**Files:**
- Create: `lib/store.ts`
- Test: `lib/store.test.ts`

**Interfaces:**
- Consumes: `Tier` from `@/lib/quality`, `SectionId` from `@/lib/content`
- Produces:
  - `type Phase = 'loading' | 'gate' | 'idle' | 'focused'`
  - `const LEGAL_TRANSITIONS: Record<Phase, Phase[]>`
  - `useStore` — Zustand hook exposing `{ phase, activeSection, muted, tier, progress, ready, enter, focusSection, blur, toggleMute, setTier, setProgress }`
  - `enter(withMusic: boolean)` moves `gate → idle` and sets `muted = !withMusic`
  - `focusSection(id)` moves `idle → focused`; `blur()` moves `focused → idle`
  - `setProgress(n)` moves `loading → gate` when `n >= 100`

- [ ] **Step 1: Write the failing test**

Create `lib/store.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest'
import { useStore, LEGAL_TRANSITIONS, type Phase } from './store'

const reset = () =>
  useStore.setState({
    phase: 'loading',
    activeSection: null,
    muted: true,
    progress: 0,
  })

describe('phase machine', () => {
  beforeEach(reset)

  it('starts in loading', () => {
    expect(useStore.getState().phase).toBe('loading')
  })

  it('advances to gate when progress reaches 100', () => {
    useStore.getState().setProgress(100)
    expect(useStore.getState().phase).toBe('gate')
  })

  it('stays in loading below 100', () => {
    useStore.getState().setProgress(99)
    expect(useStore.getState().phase).toBe('loading')
  })

  it('enter with music moves to idle and unmutes', () => {
    useStore.getState().setProgress(100)
    useStore.getState().enter(true)
    expect(useStore.getState().phase).toBe('idle')
    expect(useStore.getState().muted).toBe(false)
  })

  it('enter without music moves to idle and stays muted', () => {
    useStore.getState().setProgress(100)
    useStore.getState().enter(false)
    expect(useStore.getState().phase).toBe('idle')
    expect(useStore.getState().muted).toBe(true)
  })

  it('focusSection moves idle to focused and records the section', () => {
    useStore.getState().setProgress(100)
    useStore.getState().enter(false)
    useStore.getState().focusSection('projects')
    expect(useStore.getState().phase).toBe('focused')
    expect(useStore.getState().activeSection).toBe('projects')
  })

  it('blur returns to idle and clears the section', () => {
    useStore.getState().setProgress(100)
    useStore.getState().enter(false)
    useStore.getState().focusSection('about')
    useStore.getState().blur()
    expect(useStore.getState().phase).toBe('idle')
    expect(useStore.getState().activeSection).toBeNull()
  })

  it('refuses to focus a section while still loading', () => {
    useStore.getState().focusSection('about')
    expect(useStore.getState().phase).toBe('loading')
    expect(useStore.getState().activeSection).toBeNull()
  })

  it('refuses to enter before the gate is reached', () => {
    useStore.getState().enter(true)
    expect(useStore.getState().phase).toBe('loading')
  })

  it('switches directly between sections while focused', () => {
    useStore.getState().setProgress(100)
    useStore.getState().enter(false)
    useStore.getState().focusSection('about')
    useStore.getState().focusSection('contact')
    expect(useStore.getState().activeSection).toBe('contact')
    expect(useStore.getState().phase).toBe('focused')
  })
})

describe('LEGAL_TRANSITIONS', () => {
  it('covers every phase', () => {
    const phases: Phase[] = ['loading', 'gate', 'idle', 'focused']
    for (const p of phases) expect(LEGAL_TRANSITIONS[p]).toBeDefined()
  })

  it('makes idle and focused mutually reachable', () => {
    expect(LEGAL_TRANSITIONS.idle).toContain('focused')
    expect(LEGAL_TRANSITIONS.focused).toContain('idle')
  })

  it('does not allow jumping from loading straight to idle', () => {
    expect(LEGAL_TRANSITIONS.loading).not.toContain('idle')
  })
})
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run lib/store.test.ts`
Expected: FAIL — cannot resolve `./store`.

- [ ] **Step 3: Write the implementation**

Create `lib/store.ts`:

```ts
import { create } from 'zustand'
import type { Tier } from './quality'
import type { SectionId } from './content'

export type Phase = 'loading' | 'gate' | 'idle' | 'focused'

export const LEGAL_TRANSITIONS: Record<Phase, Phase[]> = {
  loading: ['gate'],
  gate: ['idle'],
  idle: ['focused'],
  focused: ['idle', 'focused'],
}

function canTransition(from: Phase, to: Phase): boolean {
  return LEGAL_TRANSITIONS[from].includes(to)
}

interface StoreState {
  phase: Phase
  activeSection: SectionId | null
  muted: boolean
  tier: Tier
  progress: number
  setProgress: (n: number) => void
  enter: (withMusic: boolean) => void
  focusSection: (id: SectionId) => void
  blur: () => void
  toggleMute: () => void
  setTier: (t: Tier) => void
}

export const useStore = create<StoreState>((set, get) => ({
  phase: 'loading',
  activeSection: null,
  muted: true,
  tier: 'medium',
  progress: 0,

  setProgress: (n) =>
    set((s) => ({
      progress: n,
      phase: n >= 100 && canTransition(s.phase, 'gate') ? 'gate' : s.phase,
    })),

  enter: (withMusic) => {
    if (!canTransition(get().phase, 'idle')) return
    set({ phase: 'idle', muted: !withMusic })
  },

  focusSection: (id) => {
    if (!canTransition(get().phase, 'focused')) return
    set({ phase: 'focused', activeSection: id })
  },

  blur: () => {
    if (!canTransition(get().phase, 'idle')) return
    set({ phase: 'idle', activeSection: null })
  },

  toggleMute: () => set((s) => ({ muted: !s.muted })),
  setTier: (t) => set({ tier: t }),
}))
```

- [ ] **Step 4: Run it and confirm it passes**

Run: `npx vitest run lib/store.test.ts`
Expected: PASS, 13 tests.

- [ ] **Step 5: Commit**

```bash
git add lib/store.ts lib/store.test.ts
git commit -m "feat: add phase state machine store"
```

---

### Task 6: Client boundary and canvas with placeholder geometry

The scene renders boxes at this stage. The real model arrives in Task 7 — this task proves the Next.js boundary and the canvas work in isolation, which is much easier to debug without an asset in play.

**Files:**
- Create: `components/Experience.tsx`
- Create: `components/scene/Scene.tsx`
- Modify: `app/page.tsx`
- Modify: `app/globals.css`

**Interfaces:**
- Consumes: `useStore`, `readSignals`, `resolveTier`, `TIER_SETTINGS`
- Produces: `<Experience />` — client component that dynamically imports `Scene` with `ssr: false`; `<Scene />` — the `<Canvas>` root

- [ ] **Step 1: Create the client boundary**

Create `components/Experience.tsx`:

```tsx
'use client'

import dynamic from 'next/dynamic'
import { useEffect } from 'react'
import { useStore } from '@/lib/store'
import { readSignals, resolveTier } from '@/lib/quality'

// ssr:false is illegal in a Server Component, which is exactly why this
// file carries 'use client'. three.js touches window at import time.
const Scene = dynamic(() => import('./scene/Scene'), { ssr: false })

export default function Experience() {
  const setTier = useStore((s) => s.setTier)

  useEffect(() => {
    setTier(resolveTier(readSignals()))
  }, [setTier])

  return (
    <div className="fixed inset-0 z-10">
      <Scene />
    </div>
  )
}
```

- [ ] **Step 2: Create the canvas**

Create `components/scene/Scene.tsx`:

```tsx
'use client'

import { Canvas } from '@react-three/fiber'
import { OrbitControls, AdaptiveDpr, Preload } from '@react-three/drei'
import { Suspense } from 'react'
import { useStore } from '@/lib/store'
import { TIER_SETTINGS } from '@/lib/quality'

export default function Scene() {
  const tier = useStore((s) => s.tier)
  const settings = TIER_SETTINGS[tier]

  return (
    <Canvas
      frameloop="demand"
      dpr={settings.dpr}
      shadows={settings.shadows}
      gl={{ antialias: settings.antialias }}
      camera={{ position: [4, 3, 5], fov: 40 }}
      aria-label="Decorative 3D workspace"
    >
      <color attach="background" args={['#0a0a0a']} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 8, 3]} intensity={1.2} castShadow={settings.shadows} />

      <Suspense fallback={null}>
        {/* Placeholder geometry. Replaced by <Desk /> in Task 7. */}
        <mesh position={[0, 0.5, 0]} castShadow>
          <boxGeometry args={[2, 1, 1]} />
          <meshStandardMaterial color="#8b6f47" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[20, 20]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
        <Preload all />
      </Suspense>

      <OrbitControls
        makeDefault
        enablePan={settings.pan}
        enableZoom={settings.zoom}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI / 2.1}
        minDistance={3}
        maxDistance={12}
      />
      <AdaptiveDpr pixelated />
    </Canvas>
  )
}
```

`minPolarAngle`/`maxPolarAngle` prevent orbiting below the floor. `minDistance`/`maxDistance` prevent zooming inside the desk or away into the void.

- [ ] **Step 3: Layer the canvas over the fallback**

Replace `app/page.tsx`:

```tsx
import Experience from '@/components/Experience'
import Fallback from '@/components/ui/Fallback'

export default function Home() {
  return (
    <main>
      {/* Server-rendered, visually behind the canvas, never conditionally
          mounted — this is what crawlers and screen readers consume. */}
      <div className="relative z-0">
        <Fallback />
      </div>
      <Experience />
    </main>
  )
}
```

Append to `app/globals.css`:

```css
html, body { background: #0a0a0a; }
canvas { display: block; touch-action: none; }
```

- [ ] **Step 4: Verify in the browser**

Run: `npm run dev`
Expected: a brown box on a dark floor. Left-drag orbits. Scroll zooms. The camera cannot go below the floor.

- [ ] **Step 5: Verify the fallback still server-renders**

```bash
npm run build && npm run start &
sleep 5
curl -s http://localhost:3000 | grep -c "First Project"
```

Expected: at least 1. If this returns 0, the canvas is wrongly replacing the fallback rather than layering over it. Stop the server.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add client canvas boundary with placeholder scene"
```

---

### Task 7: Asset pipeline and desk model

This task contains manual Blender work. The verification is the byte size of the output.

**Files:**
- Create: `assets/desk.blend`, `assets/desk.glb` (manual, git-ignored if large)
- Create: `public/models/desk-transformed.glb`
- Create: `public/hdri/studio-1k.hdr`, `public/hdri/studio-2k.hdr`
- Create: `components/scene/Desk.tsx` (generated)
- Create: `CREDITS.md`
- Modify: `components/scene/Scene.tsx`
- Modify: `.gitignore`

**Interfaces:**
- Consumes: nothing from prior tasks
- Produces: `<Desk />` — a component rendering the scene model, with named meshes addressable for hotspot placement

- [ ] **Step 1: Acquire assets**

Download a CC0 desk/room pack from `quaternius.com` or `kenney.nl`. Download a studio HDRI from `polyhaven.com` in **both 1K and 2K**, saving them to `public/hdri/studio-1k.hdr` and `public/hdri/studio-2k.hdr`.

Record every asset's source, author, and license in `CREDITS.md`:

```markdown
# Credits

| Asset | Source | Author | License |
|---|---|---|---|
| Desk pack | https://quaternius.com/... | Quaternius | CC0 |
| Studio HDRI | https://polyhaven.com/a/... | Poly Haven | CC0 |
```

- [ ] **Step 2: Assemble in Blender**

1. Import the pack; delete every object not part of the desk scene.
2. Join props that share a material (`Ctrl+J`) — target under 40 draw calls.
3. Apply all transforms (`Ctrl+A` → All Transforms).
4. Set the scene origin at the desk's center so orbit rotates around something sensible.
5. Bake ambient occlusion and shadows into the textures. Baked lighting costs nothing at runtime; real-time shadows cost every frame forever.
6. Export: File → Export → glTF 2.0, format **glTF Binary (.glb)**, check **Selected Objects**, `+Y Up`. Save to `assets/desk.glb`.

- [ ] **Step 3: Optimize and generate the component**

```bash
npx gltfjsx@latest assets/desk.glb --types --transform --output components/scene/Desk.tsx
```

This emits `assets/desk-transformed.glb` alongside the component. Move it into place:

```bash
mv assets/desk-transformed.glb public/models/desk-transformed.glb
```

Edit the generated `components/scene/Desk.tsx`: add `'use client'` at the top and correct the `useGLTF` path to `/models/desk-transformed.glb`.

- [ ] **Step 4: Verify the budget**

```bash
ls -lh public/models/desk-transformed.glb public/hdri/*.hdr
```

Expected: GLB **at or under 3 MB** (target 1.5 MB). If over, the fix is almost always fewer distinct materials, not smaller textures — return to Step 2 and join more meshes.

- [ ] **Step 5: Ignore the raw sources**

Append to `.gitignore`:

```
assets/*.blend
assets/*.blend1
```

Keep `assets/desk.glb` tracked as the re-optimizable source of truth unless it exceeds 50 MB.

- [ ] **Step 6: Swap the placeholder for the model**

In `components/scene/Scene.tsx`, add the imports:

```tsx
import { Environment } from '@react-three/drei'
import Desk from './Desk'
```

Replace both placeholder `<mesh>` elements inside `<Suspense>` with:

```tsx
<Desk />
<Environment files={settings.hdri} />
```

- [ ] **Step 7: Preload the model so the loader reports real progress**

Add at the bottom of `components/scene/Desk.tsx`:

```tsx
useGLTF.preload('/models/desk-transformed.glb')
```

- [ ] **Step 8: Verify in the browser**

Run: `npm run dev`
Expected: the desk renders, lit by the HDRI with visible reflections. Orbit works.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: add optimized desk model and HDRI lighting"
```

---

### Task 8: Hotspots and their accessible counterparts

**Files:**
- Create: `lib/hotspots.ts`
- Create: `components/scene/Hotspot.tsx`
- Create: `components/ui/HotspotButtons.tsx`
- Modify: `components/scene/Scene.tsx`
- Modify: `app/page.tsx`
- Test: `lib/hotspots.test.ts`

**Interfaces:**
- Consumes: `SectionId`, `SECTION_IDS` from `@/lib/content`; `useStore`
- Produces:
  - `interface HotspotDef { id: string; section: SectionId; label: string; position: [number, number, number]; scale: [number, number, number]; camera: { pos: [number, number, number]; target: [number, number, number] } }`
  - `const HOTSPOTS: HotspotDef[]`
  - `function hotspotForSection(section: SectionId): HotspotDef | undefined`

- [ ] **Step 1: Write the failing test**

Create `lib/hotspots.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { HOTSPOTS, hotspotForSection } from './hotspots'
import { SECTION_IDS } from './content'

describe('hotspots', () => {
  it('defines exactly one hotspot per section', () => {
    for (const section of SECTION_IDS) {
      expect(HOTSPOTS.filter((h) => h.section === section)).toHaveLength(1)
    }
  })

  it('has unique ids', () => {
    const ids = HOTSPOTS.map((h) => h.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('gives every hotspot a non-empty accessible label', () => {
    for (const h of HOTSPOTS) expect(h.label.length).toBeGreaterThan(0)
  })

  it('never places the camera exactly at its own target', () => {
    for (const h of HOTSPOTS) {
      expect(h.camera.pos).not.toEqual(h.camera.target)
    }
  })

  it('looks up a hotspot by section', () => {
    expect(hotspotForSection('projects')?.id).toBe('monitor')
  })
})
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run lib/hotspots.test.ts`
Expected: FAIL — cannot resolve `./hotspots`.

- [ ] **Step 3: Write the hotspot definitions**

Create `lib/hotspots.ts`. Positions are tuned by eye against your model in Step 7 — these are sane starting values for a desk at the origin.

```ts
import type { SectionId } from './content'

export interface HotspotDef {
  id: string
  section: SectionId
  label: string
  position: [number, number, number]
  scale: [number, number, number]
  camera: { pos: [number, number, number]; target: [number, number, number] }
}

export const HOTSPOTS: HotspotDef[] = [
  {
    id: 'monitor',
    section: 'projects',
    label: 'Monitor — view projects',
    position: [0, 1.2, -0.2],
    scale: [1.4, 1.0, 0.6],
    camera: { pos: [0, 1.4, 2.2], target: [0, 1.1, 0] },
  },
  {
    id: 'notebook',
    section: 'about',
    label: 'Notebook — about me',
    position: [-0.9, 0.78, 0.35],
    scale: [0.7, 0.4, 0.7],
    camera: { pos: [-1.4, 1.6, 1.8], target: [-0.9, 0.78, 0.3] },
  },
  {
    id: 'phone',
    section: 'contact',
    label: 'Phone — get in touch',
    position: [0.9, 0.78, 0.35],
    scale: [0.5, 0.4, 0.6],
    camera: { pos: [1.6, 1.5, 1.8], target: [0.9, 0.78, 0.3] },
  },
]

export function hotspotForSection(section: SectionId): HotspotDef | undefined {
  return HOTSPOTS.find((h) => h.section === section)
}
```

- [ ] **Step 4: Run it and confirm it passes**

Run: `npx vitest run lib/hotspots.test.ts`
Expected: PASS, 5 tests.

- [ ] **Step 5: Build the 3D hotspot component**

Create `components/scene/Hotspot.tsx`. The mesh is invisible but still raycasts, giving a generous hit area independent of the artist's mesh names.

```tsx
'use client'

import { useState } from 'react'
import { useThree } from '@react-three/fiber'
import { useStore } from '@/lib/store'
import type { HotspotDef } from '@/lib/hotspots'

export default function Hotspot({ def }: { def: HotspotDef }) {
  const [hovered, setHovered] = useState(false)
  const focusSection = useStore((s) => s.focusSection)
  const phase = useStore((s) => s.phase)
  const invalidate = useThree((state) => state.invalidate)

  const setCursor = (on: boolean) => {
    setHovered(on)
    document.body.style.cursor = on ? 'pointer' : 'auto'
    invalidate() // frameloop is "demand" — without this the hover never draws
  }

  return (
    <mesh
      position={def.position}
      scale={def.scale}
      visible={false}
      onPointerOver={(e) => {
        e.stopPropagation()
        if (phase === 'idle') setCursor(true)
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        setCursor(false)
      }}
      onClick={(e) => {
        e.stopPropagation()
        if (phase === 'idle') {
          setCursor(false)
          focusSection(def.section)
        }
      }}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial transparent opacity={hovered ? 0.08 : 0} />
    </mesh>
  )
}
```

- [ ] **Step 6: Build the keyboard-accessible counterparts**

Create `components/ui/HotspotButtons.tsx`. These are visually hidden but focusable, so keyboard users reach every 3D target.

```tsx
'use client'

import { HOTSPOTS } from '@/lib/hotspots'
import { useStore } from '@/lib/store'

export default function HotspotButtons() {
  const focusSection = useStore((s) => s.focusSection)

  return (
    <div className="sr-only">
      {HOTSPOTS.map((h) => (
        <button key={h.id} onClick={() => focusSection(h.section)}>
          {h.label}
        </button>
      ))}
    </div>
  )
}
```

Append the `sr-only` utility to `app/globals.css` if Tailwind's version is not already available:

```css
.sr-only {
  position: absolute; width: 1px; height: 1px;
  padding: 0; margin: -1px; overflow: hidden;
  clip: rect(0,0,0,0); white-space: nowrap; border: 0;
}
```

- [ ] **Step 7: Wire both into the scene and page**

In `components/scene/Scene.tsx`, import and render inside `<Suspense>`, after `<Desk />`:

```tsx
import Hotspot from './Hotspot'
import { HOTSPOTS } from '@/lib/hotspots'
```

```tsx
{HOTSPOTS.map((h) => <Hotspot key={h.id} def={h} />)}
```

In `components/Experience.tsx`, render `<HotspotButtons />` as a sibling of `<Scene />` inside the wrapper div.

- [ ] **Step 8: Tune positions against the real model**

Run `npm run dev`. Temporarily set `visible={true}` and `opacity={0.3}` in `Hotspot.tsx` to see the boxes, adjust each `position`/`scale` in `lib/hotspots.ts` until they sit over the right objects, then set `visible={false}` back.

Expected: cursor becomes a pointer over the monitor, notebook, and phone.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: add 3D hotspots with keyboard-accessible counterparts"
```

---

### Task 9: GSAP camera rig

**Files:**
- Create: `components/scene/CameraRig.tsx`
- Create: `lib/motion.ts`
- Modify: `components/scene/Scene.tsx`
- Test: `lib/motion.test.ts`

**Interfaces:**
- Consumes: `useStore`, `hotspotForSection`
- Produces:
  - `function prefersReducedMotion(): boolean`
  - `const IDLE_CAMERA: { pos: [number, number, number]; target: [number, number, number] }`
  - `<CameraRig />` — drives camera position from `activeSection`

- [ ] **Step 1: Write the failing test**

Create `lib/motion.test.ts`:

```ts
import { describe, it, expect, vi, afterEach } from 'vitest'
import { prefersReducedMotion, IDLE_CAMERA } from './motion'

afterEach(() => vi.unstubAllGlobals())

describe('prefersReducedMotion', () => {
  it('is true when the media query matches', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    expect(prefersReducedMotion()).toBe(true)
  })

  it('is false when the media query does not match', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    expect(prefersReducedMotion()).toBe(false)
  })

  it('is false when matchMedia is unavailable', () => {
    vi.stubGlobal('matchMedia', undefined)
    expect(prefersReducedMotion()).toBe(false)
  })
})

describe('IDLE_CAMERA', () => {
  it('does not sit at its own target', () => {
    expect(IDLE_CAMERA.pos).not.toEqual(IDLE_CAMERA.target)
  })
})
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run lib/motion.test.ts`
Expected: FAIL — cannot resolve `./motion`.

- [ ] **Step 3: Write the implementation**

Create `lib/motion.ts`:

```ts
export const IDLE_CAMERA = {
  pos: [4, 3, 5] as [number, number, number],
  target: [0, 0.8, 0] as [number, number, number],
}

export const FLIGHT_DURATION = 1.1
export const FLIGHT_EASE = 'power3.inOut'

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
```

- [ ] **Step 4: Run it and confirm it passes**

Run: `npx vitest run lib/motion.test.ts`
Expected: PASS, 4 tests.

- [ ] **Step 5: Build the camera rig**

Create `components/scene/CameraRig.tsx`:

```tsx
'use client'

import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import gsap from 'gsap'
import type { Vector3 } from 'three'
import { useStore } from '@/lib/store'
import { hotspotForSection } from '@/lib/hotspots'
import { IDLE_CAMERA, FLIGHT_DURATION, FLIGHT_EASE, prefersReducedMotion } from '@/lib/motion'

// Minimal structural type for what this component touches on OrbitControls.
// Avoids importing three-stdlib, which is only a transitive dependency of drei
// and must not be imported directly without being installed.
interface ControlsLike {
  enabled: boolean
  target: Vector3
}

export default function CameraRig() {
  const activeSection = useStore((s) => s.activeSection)
  const camera = useThree((state) => state.camera)
  const invalidate = useThree((state) => state.invalidate)
  const controls = useThree((state) => state.controls) as ControlsLike | null
  const tween = useRef<gsap.core.Timeline | null>(null)

  useEffect(() => {
    if (!controls) return

    const destination = activeSection
      ? hotspotForSection(activeSection)?.camera ?? IDLE_CAMERA
      : IDLE_CAMERA

    // Orbit fights a tween for control of the camera. Disable while flying.
    controls.enabled = false
    tween.current?.kill()

    const duration = prefersReducedMotion() ? 0 : FLIGHT_DURATION
    const [px, py, pz] = destination.pos
    const [tx, ty, tz] = destination.target

    tween.current = gsap
      .timeline({
        onUpdate: invalidate, // frameloop="demand" renders nothing without this
        onComplete: () => {
          controls.enabled = true
          invalidate()
        },
      })
      .to(camera.position, { x: px, y: py, z: pz, duration, ease: FLIGHT_EASE }, 0)
      .to(controls.target, { x: tx, y: ty, z: tz, duration, ease: FLIGHT_EASE }, 0)

    return () => {
      tween.current?.kill()
    }
  }, [activeSection, camera, controls, invalidate])

  return null
}
```

- [ ] **Step 6: Mount it**

In `components/scene/Scene.tsx`, add `import CameraRig from './CameraRig'` and render `<CameraRig />` **after** `<OrbitControls makeDefault ... />`. Order matters: `makeDefault` is what publishes controls to `useThree`, and the rig reads it.

- [ ] **Step 7: Verify in the browser**

Run: `npm run dev`. Click the monitor.
Expected: the camera flies smoothly to frame it and orbit is disabled during the flight, then re-enabled.

With OS-level "reduce motion" enabled, expect an instant cut instead.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add GSAP camera rig driven by active section"
```

---

### Task 10: Loader, entry gate, and audio

**Files:**
- Create: `components/ui/Loader.tsx`
- Create: `components/ui/AudioController.tsx`
- Create: `components/scene/ProgressBridge.tsx`
- Modify: `components/Experience.tsx`
- Modify: `components/scene/Scene.tsx`
- Test: `components/ui/Loader.test.tsx`

**Interfaces:**
- Consumes: `useStore`
- Produces: `<Loader />` (overlay for `loading` and `gate` phases), `<AudioController />`, `<ProgressBridge />` (pipes drei's `useProgress` into the store)

- [ ] **Step 1: Write the failing test**

Create `components/ui/Loader.test.tsx`:

```tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Loader from './Loader'
import { useStore } from '@/lib/store'

beforeEach(() => {
  useStore.setState({ phase: 'loading', progress: 0, muted: true, activeSection: null })
})

describe('Loader', () => {
  it('shows the rounded percentage while loading', () => {
    useStore.setState({ progress: 42.7 })
    render(<Loader />)
    expect(screen.getByText('43%')).toBeInTheDocument()
  })

  it('shows both entry buttons at the gate', () => {
    useStore.getState().setProgress(100)
    render(<Loader />)
    expect(screen.getByRole('button', { name: /enter$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /without music/i })).toBeInTheDocument()
  })

  it('entering with music unmutes and advances to idle', async () => {
    useStore.getState().setProgress(100)
    render(<Loader />)
    await userEvent.click(screen.getByRole('button', { name: /enter$/i }))
    expect(useStore.getState().phase).toBe('idle')
    expect(useStore.getState().muted).toBe(false)
  })

  it('entering without music stays muted', async () => {
    useStore.getState().setProgress(100)
    render(<Loader />)
    await userEvent.click(screen.getByRole('button', { name: /without music/i }))
    expect(useStore.getState().phase).toBe('idle')
    expect(useStore.getState().muted).toBe(true)
  })

  it('renders nothing once idle', () => {
    useStore.getState().setProgress(100)
    useStore.getState().enter(false)
    const { container } = render(<Loader />)
    expect(container).toBeEmptyDOMElement()
  })
})
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run components/ui/Loader.test.tsx`
Expected: FAIL — cannot resolve `./Loader`.

- [ ] **Step 3: Write the loader**

Create `components/ui/Loader.tsx`:

```tsx
'use client'

import { useStore } from '@/lib/store'

export default function Loader() {
  const phase = useStore((s) => s.phase)
  const progress = useStore((s) => s.progress)
  const enter = useStore((s) => s.enter)

  if (phase !== 'loading' && phase !== 'gate') return null

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-neutral-950 text-neutral-200">
      {phase === 'loading' ? (
        <p className="text-4xl tabular-nums">{Math.round(progress)}%</p>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <button
            className="rounded border border-neutral-600 px-8 py-3 hover:bg-neutral-800"
            onClick={() => enter(true)}
          >
            Enter
          </button>
          <button
            className="text-sm text-neutral-400 underline hover:text-neutral-200"
            onClick={() => enter(false)}
          >
            Enter without music
          </button>
        </div>
      )}
    </div>
  )
}
```

The gate exists for a technical reason, not a stylistic one: browsers block audio autoplay until a user gesture, and this click is that gesture.

- [ ] **Step 4: Run it and confirm it passes**

Run: `npx vitest run components/ui/Loader.test.tsx`
Expected: PASS, 5 tests.

- [ ] **Step 5: Bridge real loading progress into the store**

Create `components/scene/ProgressBridge.tsx`. This must live inside `<Canvas>` — `useProgress` reads three.js's loading manager.

```tsx
'use client'

import { useEffect } from 'react'
import { useProgress } from '@react-three/drei'
import { useStore } from '@/lib/store'

export default function ProgressBridge() {
  const { progress } = useProgress()
  const setProgress = useStore((s) => s.setProgress)

  useEffect(() => {
    setProgress(progress)
  }, [progress, setProgress])

  return null
}
```

Mount it in `components/scene/Scene.tsx` inside `<Canvas>` but **outside** `<Suspense>`, so it keeps reporting while suspended content loads.

- [ ] **Step 6: Add the audio controller**

Place a loop-friendly track at `public/audio/ambient.mp3` (record its license in `CREDITS.md`). Create `components/ui/AudioController.tsx`:

```tsx
'use client'

import { useEffect, useRef } from 'react'
import { useStore } from '@/lib/store'

export default function AudioController() {
  const muted = useStore((s) => s.muted)
  const phase = useStore((s) => s.phase)
  const toggleMute = useStore((s) => s.toggleMute)
  const audio = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (!audio.current) return
    if (muted || phase === 'loading' || phase === 'gate') {
      audio.current.pause()
    } else {
      // Only reachable after the gate click, which satisfies the browser's
      // user-gesture requirement for playback.
      audio.current.play().catch(() => {})
    }
  }, [muted, phase])

  if (phase === 'loading' || phase === 'gate') return null

  return (
    <>
      <audio ref={audio} src="/audio/ambient.mp3" loop preload="none" />
      <button
        className="fixed bottom-6 right-6 z-40 rounded border border-neutral-700 px-3 py-2 text-sm text-neutral-300"
        onClick={toggleMute}
        aria-label={muted ? 'Unmute background music' : 'Mute background music'}
      >
        {muted ? 'Sound off' : 'Sound on'}
      </button>
    </>
  )
}
```

- [ ] **Step 7: Mount the overlays**

In `components/Experience.tsx`, render `<Loader />` and `<AudioController />` as siblings of `<Scene />`.

- [ ] **Step 8: Verify in the browser**

Run: `npm run dev`
Expected: a real percentage counting up, then the gate. "Enter" plays music; "Enter without music" does not. The corner toggle works either way.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: add loader, entry gate, and audio control"
```

---

### Task 11: Navigation and content panels

**Files:**
- Create: `components/ui/Nav.tsx`
- Create: `components/ui/Panel.tsx`
- Create: `components/ui/ProjectCarousel.tsx`
- Modify: `components/Experience.tsx`
- Test: `components/ui/Panel.test.tsx`, `components/ui/Nav.test.tsx`

**Interfaces:**
- Consumes: `useStore`, `content`, `SECTION_IDS`
- Produces: `<Nav />`, `<Panel />`, `<ProjectCarousel />`

- [ ] **Step 1: Write the failing tests**

Create `components/ui/Nav.test.tsx`:

```tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Nav from './Nav'
import { useStore } from '@/lib/store'

beforeEach(() => {
  useStore.setState({ phase: 'idle', activeSection: null, progress: 100 })
})

describe('Nav', () => {
  it('renders a button per section', () => {
    render(<Nav />)
    for (const label of ['About', 'Projects', 'Contact']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
    }
  })

  it('clicking a nav button focuses that section', async () => {
    render(<Nav />)
    await userEvent.click(screen.getByRole('button', { name: 'Projects' }))
    expect(useStore.getState().activeSection).toBe('projects')
    expect(useStore.getState().phase).toBe('focused')
  })

  it('marks the active section with aria-current', async () => {
    render(<Nav />)
    await userEvent.click(screen.getByRole('button', { name: 'About' }))
    expect(screen.getByRole('button', { name: 'About' })).toHaveAttribute('aria-current', 'true')
  })
})
```

Create `components/ui/Panel.test.tsx`:

```tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Panel from './Panel'
import { useStore } from '@/lib/store'
import { content } from '@/lib/content'

beforeEach(() => {
  useStore.setState({ phase: 'idle', activeSection: null, progress: 100 })
})

const focus = (id: 'about' | 'projects' | 'contact') =>
  useStore.setState({ phase: 'focused', activeSection: id })

describe('Panel', () => {
  it('renders nothing when no section is active', () => {
    const { container } = render(<Panel />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders the bio for about', () => {
    focus('about')
    render(<Panel />)
    expect(screen.getByText(content.bio)).toBeInTheDocument()
  })

  it('renders the email for contact', () => {
    focus('contact')
    render(<Panel />)
    expect(screen.getByRole('link', { name: content.email })).toBeInTheDocument()
  })

  it('is a labelled dialog', () => {
    focus('about')
    render(<Panel />)
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-label', 'About')
  })

  it('closes on the close button', async () => {
    focus('about')
    render(<Panel />)
    await userEvent.click(screen.getByRole('button', { name: /close/i }))
    expect(useStore.getState().phase).toBe('idle')
  })

  it('closes on Escape', async () => {
    focus('about')
    render(<Panel />)
    await userEvent.keyboard('{Escape}')
    expect(useStore.getState().phase).toBe('idle')
  })
})
```

- [ ] **Step 2: Run them and confirm they fail**

Run: `npx vitest run components/ui/Nav.test.tsx components/ui/Panel.test.tsx`
Expected: FAIL — cannot resolve the modules.

- [ ] **Step 3: Write the nav**

Create `components/ui/Nav.tsx`. It dispatches the *same* action as the hotspots, which is what makes the nav feel part of the scene.

```tsx
'use client'

import { useStore } from '@/lib/store'
import { SECTION_IDS, type SectionId } from '@/lib/content'

const LABELS: Record<SectionId, string> = {
  about: 'About',
  projects: 'Projects',
  contact: 'Contact',
}

export default function Nav() {
  const phase = useStore((s) => s.phase)
  const activeSection = useStore((s) => s.activeSection)
  const focusSection = useStore((s) => s.focusSection)
  const blur = useStore((s) => s.blur)

  if (phase === 'loading' || phase === 'gate') return null

  const go = (id: SectionId) => {
    if (activeSection === id) blur()
    else focusSection(id)
  }

  return (
    <nav className="fixed left-6 top-6 z-40 flex gap-4 text-sm text-neutral-300">
      {SECTION_IDS.map((id) => (
        <button
          key={id}
          onClick={() => go(id)}
          aria-current={activeSection === id ? 'true' : undefined}
          className={activeSection === id ? 'underline' : 'hover:underline'}
        >
          {LABELS[id]}
        </button>
      ))}
    </nav>
  )
}
```

- [ ] **Step 4: Write the panel**

Create `components/ui/Panel.tsx`:

```tsx
'use client'

import { useEffect, useRef } from 'react'
import { useStore } from '@/lib/store'
import { content, type SectionId } from '@/lib/content'
import ProjectCarousel from './ProjectCarousel'

const TITLES: Record<SectionId, string> = {
  about: 'About',
  projects: 'Projects',
  contact: 'Contact',
}

export default function Panel() {
  const activeSection = useStore((s) => s.activeSection)
  const blur = useStore((s) => s.blur)
  const ref = useRef<HTMLDivElement>(null)
  const restoreFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!activeSection) return
    restoreFocus.current = document.activeElement as HTMLElement
    ref.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') blur()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      restoreFocus.current?.focus()
    }
  }, [activeSection, blur])

  if (!activeSection) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={TITLES[activeSection]}
      tabIndex={-1}
      ref={ref}
      className="fixed right-0 top-0 z-40 h-full w-full max-w-md overflow-y-auto bg-neutral-900/95 p-8 text-neutral-200 backdrop-blur"
    >
      <button
        onClick={blur}
        aria-label="Close panel"
        className="absolute right-6 top-6 text-neutral-400 hover:text-neutral-100"
      >
        Close
      </button>

      <h2 className="mt-8 text-2xl font-medium">{TITLES[activeSection]}</h2>

      {activeSection === 'about' && <p className="mt-4 leading-relaxed">{content.bio}</p>}

      {activeSection === 'projects' && <ProjectCarousel />}

      {activeSection === 'contact' && (
        <div className="mt-4 space-y-3">
          <a className="underline" href={`mailto:${content.email}`}>
            {content.email}
          </a>
          <ul className="space-y-1">
            {content.links.map((link) => (
              <li key={link.href}>
                <a className="underline" href={link.href}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 5: Write the carousel**

Create `components/ui/ProjectCarousel.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { content } from '@/lib/content'

export default function ProjectCarousel() {
  const [index, setIndex] = useState(0)
  const total = content.projects.length
  const project = content.projects[index]

  const move = (delta: number) => setIndex((i) => (i + delta + total) % total)

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between text-sm text-neutral-400">
        <button onClick={() => move(-1)} aria-label="Previous project">‹</button>
        <span className="tabular-nums">{index + 1}/{total}</span>
        <button onClick={() => move(1)} aria-label="Next project">›</button>
      </div>

      <article className="mt-4">
        <h3 className="text-lg font-medium">{project.title}</h3>
        <p className="mt-2 text-neutral-400">{project.description}</p>
        <p className="mt-2 text-sm text-neutral-500">{project.tech.join(' · ')}</p>
        {project.url && (
          <a className="mt-3 inline-block underline" href={project.url}>
            Visit {project.title}
          </a>
        )}
      </article>
    </div>
  )
}
```

- [ ] **Step 6: Run the tests and confirm they pass**

Run: `npx vitest run components/ui/`
Expected: PASS — all Nav, Panel, Loader, and Fallback tests green.

- [ ] **Step 7: Mount the overlays**

In `components/Experience.tsx`, render `<Nav />` and `<Panel />` as siblings of `<Scene />`.

- [ ] **Step 8: Verify in the browser**

Run: `npm run dev`
Expected: nav opens panels and flies the camera; clicking the monitor does the identical thing; Escape closes; Tab reaches everything without touching the canvas.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: add navigation, content panel, and project carousel"
```

---

### Task 12: Post-processing and adaptive performance

**Files:**
- Create: `components/scene/Effects.tsx`
- Modify: `components/scene/Scene.tsx`

**Interfaces:**
- Consumes: `useStore`, `TIER_SETTINGS`
- Produces: `<Effects />` — renders `null` when the tier disables all effects

- [ ] **Step 1: Write the effects component**

Create `components/scene/Effects.tsx`:

```tsx
'use client'

import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import { useStore } from '@/lib/store'
import { TIER_SETTINGS } from '@/lib/quality'

export default function Effects() {
  const tier = useStore((s) => s.tier)
  const { bloom, vignette } = TIER_SETTINGS[tier]

  // An EffectComposer with no passes still costs a full-screen render.
  if (!bloom && !vignette) return null

  return (
    <EffectComposer>
      {bloom ? <Bloom intensity={0.4} luminanceThreshold={0.85} mipmapBlur /> : <></>}
      {vignette ? <Vignette offset={0.3} darkness={0.6} /> : <></>}
    </EffectComposer>
  )
}
```

- [ ] **Step 2: Add live performance demotion**

In `components/scene/Scene.tsx`, import:

```tsx
import { PerformanceMonitor } from '@react-three/drei'
import Effects from './Effects'
import type { Tier } from '@/lib/quality'
```

Read the setter and add the demotion handler inside the component:

```tsx
const setTier = useStore((s) => s.setTier)

const demote = () => {
  const next: Record<Tier, Tier> = { high: 'medium', medium: 'low', low: 'low' }
  setTier(next[tier])
}
```

Render inside `<Canvas>`, after `<AdaptiveDpr pixelated />`:

```tsx
<PerformanceMonitor onDecline={demote} />
<Effects />
```

This catches the device your heuristics guessed wrong — the cheap tablet with eight cores and a poor GPU.

- [ ] **Step 3: Verify tier switching visually**

Run `npm run dev`, open DevTools → Rendering → CPU throttling 6×.
Expected: framerate drops, the tier demotes, and bloom disappears. No crash, no black screen.

- [ ] **Step 4: Verify demand rendering**

With the scene idle and untouched, confirm in DevTools' Performance panel that frames are **not** being drawn continuously.
Expected: near-zero GPU activity while idle. If frames render continuously, something is calling `useFrame` unconditionally.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add tier-gated post-processing and live demotion"
```

---

### Task 13: WebGL failure handling

**Files:**
- Create: `lib/webgl.ts`
- Create: `components/SceneErrorBoundary.tsx`
- Modify: `components/Experience.tsx`
- Test: `lib/webgl.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces:
  - `function hasWebGL(): boolean`
  - `<SceneErrorBoundary>` — class component rendering nothing on error, so the fallback shows through

- [ ] **Step 1: Write the failing test**

Create `lib/webgl.test.ts`:

```ts
import { describe, it, expect, vi, afterEach } from 'vitest'
import { hasWebGL } from './webgl'

afterEach(() => vi.restoreAllMocks())

describe('hasWebGL', () => {
  it('is true when a webgl context is returned', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as never)
    expect(hasWebGL()).toBe(true)
  })

  it('is false when no context is returned', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    expect(hasWebGL()).toBe(false)
  })

  it('is false when getContext throws', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(hasWebGL()).toBe(false)
  })
})
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run lib/webgl.test.ts`
Expected: FAIL — cannot resolve `./webgl`.

- [ ] **Step 3: Write the implementation**

Create `lib/webgl.ts`:

```ts
export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      canvas.getContext('webgl2') || canvas.getContext('webgl')
    )
  } catch {
    return false
  }
}
```

- [ ] **Step 4: Run it and confirm it passes**

Run: `npx vitest run lib/webgl.test.ts`
Expected: PASS, 3 tests.

- [ ] **Step 5: Write the error boundary**

Create `components/SceneErrorBoundary.tsx`:

```tsx
'use client'

import { Component, type ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { failed: boolean }

export default class SceneErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error) {
    console.error('3D scene failed, falling back to HTML:', error)
  }

  render() {
    // Rendering nothing reveals the always-present HTML fallback beneath.
    return this.state.failed ? null : this.props.children
  }
}
```

- [ ] **Step 6: Gate the scene on WebGL support**

Rewrite `components/Experience.tsx`:

```tsx
'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { useStore } from '@/lib/store'
import { readSignals, resolveTier } from '@/lib/quality'
import { hasWebGL } from '@/lib/webgl'
import SceneErrorBoundary from './SceneErrorBoundary'
import Loader from './ui/Loader'
import Nav from './ui/Nav'
import Panel from './ui/Panel'
import AudioController from './ui/AudioController'
import HotspotButtons from './ui/HotspotButtons'

const Scene = dynamic(() => import('./scene/Scene'), { ssr: false })

export default function Experience() {
  const setTier = useStore((s) => s.setTier)
  const [supported, setSupported] = useState<boolean | null>(null)

  useEffect(() => {
    const ok = hasWebGL()
    setSupported(ok)
    if (ok) setTier(resolveTier(readSignals()))
  }, [setTier])

  // null means "not yet checked" — render nothing rather than flashing
  // the fallback on devices that do support WebGL.
  if (supported !== true) return null

  return (
    <SceneErrorBoundary>
      <div className="fixed inset-0 z-10">
        <Scene />
        <HotspotButtons />
      </div>
      <Loader />
      <Nav />
      <Panel />
      <AudioController />
    </SceneErrorBoundary>
  )
}
```

- [ ] **Step 7: Verify the fallback path**

In Chrome, visit `chrome://settings` and disable hardware acceleration, or run Chrome with `--disable-gpu`.
Expected: the HTML fallback renders in full — bio, projects, contact links — with no error screen and no stuck loader.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: handle missing WebGL and scene errors via HTML fallback"
```

---

### Task 14: Playwright smoke tests

**Files:**
- Create: `playwright.config.ts`
- Create: `e2e/smoke.spec.ts`
- Modify: `package.json`

**Interfaces:**
- Consumes: the running app
- Produces: `npm run test:e2e`

- [ ] **Step 1: Install Playwright**

```bash
npm install -D @playwright/test
npx playwright install chromium
```

- [ ] **Step 2: Write the config**

Create `playwright.config.ts`. The `--use-gl=swiftshader` flag is mandatory: without it headless Chromium has no WebGL, every test silently lands in the fallback path, and the suite goes green while testing nothing.

```ts
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:3000',
    launchOptions: {
      args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
    },
  },
  webServer: {
    command: 'npm run build && npm run start',
    url: 'http://localhost:3000',
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
  },
})
```

- [ ] **Step 3: Write the smoke tests**

Create `e2e/smoke.spec.ts`. These drive buttons, never raycast clicks at canvas coordinates — coordinate clicks depend on camera position and break constantly. This is sound coverage because nav and hotspots share one action path, so exercising the button exercises the hotspot's logic.

```ts
import { test, expect } from '@playwright/test'

test('loader reaches the entry gate', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: /^Enter$/ })).toBeVisible({ timeout: 45_000 })
})

test('activating Projects opens the projects panel', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /without music/i }).click()
  await page.getByRole('button', { name: 'Projects' }).click()
  const dialog = page.getByRole('dialog', { name: 'Projects' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByText('1/')).toBeVisible()
})

test('the hotspot button reaches the same panel as the nav', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /without music/i }).click()
  await page.getByRole('button', { name: /Monitor — view projects/ }).click()
  await expect(page.getByRole('dialog', { name: 'Projects' })).toBeVisible()
})

test('keyboard alone reaches every section and Escape closes', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /without music/i }).click()

  for (const section of ['About', 'Projects', 'Contact']) {
    await page.getByRole('button', { name: section }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog', { name: section })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
  }
})
```

- [ ] **Step 4: Add the script**

In `package.json`, add to `"scripts"`:

```json
"test:e2e": "playwright test"
```

- [ ] **Step 5: Run them and confirm they pass**

Run: `npm run test:e2e`
Expected: PASS, 4 tests. A failure at the first test usually means WebGL is unavailable — verify the swiftshader flags took effect.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "test: add Playwright smoke tests"
```

---

### Task 15: Lighthouse budget gate and deploy

**Files:**
- Create: `lighthouserc.json`
- Create: `.github/workflows/ci.yml`
- Modify: `package.json`
- Modify: `README.md`

**Interfaces:**
- Consumes: the built app
- Produces: `npm run test:perf`; CI that fails on budget regression

- [ ] **Step 1: Install Lighthouse CI**

```bash
npm install -D @lhci/cli
```

- [ ] **Step 2: Write the budget**

Create `lighthouserc.json`. These are the spec's ceilings, and this file is what stops slow regression back to a 40 MB scene.

```json
{
  "ci": {
    "collect": {
      "startServerCommand": "npm run start",
      "url": ["http://localhost:3000"],
      "numberOfRuns": 1,
      "settings": { "preset": "desktop" }
    },
    "assert": {
      "assertions": {
        "categories:accessibility": ["error", { "minScore": 0.95 }],
        "categories:seo": ["error", { "minScore": 0.9 }],
        "interactive": ["error", { "maxNumericValue": 4000 }],
        "resource-summary:total:size": ["error", { "maxNumericValue": 6000000 }],
        "resource-summary:script:size": ["warn", { "maxNumericValue": 1200000 }],
        "unused-javascript": "off",
        "uses-responsive-images": "off"
      }
    },
    "upload": { "target": "temporary-public-storage" }
  }
}
```

The accessibility and SEO thresholds are the real gate — they verify that the server-rendered fallback is doing its job, which no unit test can confirm.

- [ ] **Step 3: Add the script**

```json
"test:perf": "lhci autorun"
```

- [ ] **Step 4: Run it and confirm it passes**

```bash
npm run build && npm run test:perf
```

Expected: all assertions pass. If total size fails, revisit the Task 7 budget — the fix is fewer distinct materials.

- [ ] **Step 5: Add CI**

Create `.github/workflows/ci.yml`:

```yaml
name: CI
on: [push, pull_request]

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build
      - run: npx playwright install --with-deps chromium
      - run: npm run test:e2e
      - run: npm run test:perf
```

- [ ] **Step 6: Document the project**

Replace `README.md`:

````markdown
# 3D Portfolio

An orbitable 3D desk scene built with Next.js and react-three-fiber, with a
server-rendered HTML layer that works without WebGL.

## Develop

```bash
npm install
npm run dev
```

## Test

```bash
npm test          # unit — logic, store, components
npm run test:e2e  # Playwright smoke tests
npm run test:perf # Lighthouse budget gate
```

## Update the 3D model

Edit `assets/desk.blend`, export to `assets/desk.glb`, then:

```bash
npx gltfjsx@latest assets/desk.glb --types --transform --output components/scene/Desk.tsx
mv assets/desk-transformed.glb public/models/desk-transformed.glb
```

Keep the GLB at or under 3 MB. When over budget, reduce distinct materials
rather than texture size.

## Edit content

All copy lives in `lib/content.ts`, validated by zod. Hotspot positions and
camera framing live in `lib/hotspots.ts`.

Asset licenses are recorded in `CREDITS.md`.
````

- [ ] **Step 7: Deploy**

Push to GitHub, then import the repo at `vercel.com/new`. No configuration needed — Next.js is detected automatically and the free tier is more than sufficient.

Verify the deployed URL on a real phone: the scene should load, orbit should work, and the tier should resolve to `low`.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "ci: add Lighthouse budget gate and project docs"
```

---

## Self-review notes

**Spec coverage:** Stack → Task 1. Content model → Task 2. HTML fallback and SEO → Tasks 3, 13. Architecture and client boundary → Task 6. Asset pipeline and budget → Task 7. Hotspots and object→section mapping → Task 8. Phase machine → Task 5. Camera transitions and reduced motion → Task 9. Loader, gate, audio → Task 10. Nav, panel, carousel → Task 11. Tiers, adaptive DPR, demand rendering, live demotion → Tasks 4, 6, 12. Failure handling → Task 13. Accessibility → Tasks 8, 11, 13, 15. Testing → Tasks 14, 15.

**Known deviations from a pure-TDD flow**, all deliberate:

- Tasks 6, 7, and 12 verify in a browser rather than with a unit test. R3F components require a GPU context that jsdom does not provide, and the spec forbids pixel-diff tests against a 3D render. Their behavior is covered by Task 14's Playwright tests instead.
- Task 7 is manual Blender work; its check is the output file size against the budget.
