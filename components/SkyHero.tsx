'use client'

import { Fragment, useEffect, useRef, type CSSProperties } from 'react'
import { content } from '@/lib/content'
import { bindHiker, poseHiker, summitPose } from '@/lib/hikerRig'
import {
  Birds,
  CloudFilters,
  Clouds,
  MOUNTAIN_VIEWBOX,
  Mountains,
  ShootingStars,
  SUMMIT_X,
  skylineAt,
} from './SkyAmbient'

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
// smoothstep between edges e0..e1
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}

// deterministic PRNG so the starfield matches between server and client render
function makeStars(count: number) {
  let s = 1337
  const rnd = () => {
    s = (s * 1664525 + 1013904223) & 0x7fffffff
    return s / 0x7fffffff
  }
  return Array.from({ length: count }, () => ({
    x: +(rnd() * 1440).toFixed(1),
    y: +(rnd() * 640).toFixed(1),
    r: +(0.5 + rnd() * 1.6).toFixed(2),
    o: +(0.35 + rnd() * 0.65).toFixed(2),
    d: +(rnd() * 4).toFixed(2),
  }))
}

const STARS = makeStars(120)

// the hiker is drawn ~22 viewBox units tall; this scales him up
const HIKER_SIZE = 1.2

export function SkyHero() {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // the hiker walks the skyline toward the summit as p goes 0 → 1
    const mountains = section.querySelector<SVGSVGElement>('.mountains')
    const rig = bindHiker(mountains ?? section)
    const { hiker, face, lean } = rig
    const flag = section.querySelector<SVGGElement>('[data-summit-flag]')
    let lastX: number | null = null
    let stride = 0
    let facing = 1

    // which slice of the 1440-wide viewBox is actually on screen (the svg uses
    // `slice`, so phones crop the sides)
    const visibleSpan = () => {
      if (!mountains) return [0, MOUNTAIN_VIEWBOX.W]
      const r = mountains.getBoundingClientRect()
      const scale = Math.max(r.width / MOUNTAIN_VIEWBOX.W, r.height / MOUNTAIN_VIEWBOX.H)
      // 0×0 while the page is being swapped out on navigation
      if (!scale) return [0, MOUNTAIN_VIEWBOX.W]
      const offset = (r.width - MOUNTAIN_VIEWBOX.W * scale) / 2
      return [-offset / scale, (r.width - offset) / scale]
    }

    const moveHiker = (p: number) => {
      if (!hiker || !face || !lean || !flag || !mountains) return
      const [x0, x1] = visibleSpan()
      // on wide screens the buttons sit low on the left, so start clear of them
      const start = x0 + (x1 - x0) * (window.innerWidth > 720 ? 0.3 : 0.06)
      const t = smooth(0.03, 0.8, p)
      // he stops a step short of the summit so the flag stands beside him
      const x = lerp(start, SUMMIT_X - 9, t)
      const y = skylineAt(x, p)

      // lean into the slope, face the way he's walking
      const slope = (Math.atan2(skylineAt(x + 4, p) - skylineAt(x - 4, p), 8) * 180) / Math.PI
      if (lastX !== null && Math.abs(x - lastX) > 0.05) facing = x > lastX ? 1 : -1
      // the walk cycle advances with distance covered, so he only steps while moving
      if (lastX !== null) stride += Math.abs(x - lastX) * 0.3
      lastX = x
      const atTop = smooth(0.975, 1, t)

      hiker.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)
      face.setAttribute('transform', `scale(${facing * HIKER_SIZE} ${HIKER_SIZE})`)
      lean.setAttribute('transform', `rotate(${clamp(slope * facing * 0.35, -20, 20).toFixed(2)})`)
      poseHiker(rig, stride, summitPose, atTop)
      flag.setAttribute('transform', `translate(${SUMMIT_X} ${skylineAt(SUMMIT_X, p).toFixed(2)})`)
      mountains.classList.toggle('is-summit', t > 0.995)
    }

    // one progress value p (0 = day, 1 = night) drives every layer via CSS vars
    const apply = (p: number) => {
      moveHiker(p)
      const day = 1 - smooth(0.12, 0.5, p)
      const dusk = smooth(0.12, 0.42, p) * (1 - smooth(0.5, 0.8, p))
      const night = smooth(0.45, 0.8, p)
      const stars = smooth(0.55, 0.9, p)

      // sun sinks behind the horizon over the first ~55% of the scroll
      const sunT = smooth(0, 0.55, p)
      const sunY = lerp(46, 128, sunT)
      const sunX = lerp(70, 64, sunT)

      // moon rises in an arc from behind the horizon as the sun leaves
      const moonT = smooth(0.38, 0.92, p)
      const moonX = lerp(86, 72, moonT)
      const moonY = 128 - Math.sin((moonT * Math.PI) / 2) * 88

      // headline swaps in sequence (day out, then night in) so they never overlap
      const dayCopy = 1 - smooth(0.28, 0.4, p)
      const nightCopy = smooth(0.42, 0.56, p)

      const st = section.style
      st.setProperty('--p', p.toFixed(4))
      st.setProperty('--day-o', day.toFixed(3))
      st.setProperty('--dusk-o', dusk.toFixed(3))
      st.setProperty('--night-o', night.toFixed(3))
      st.setProperty('--stars-o', stars.toFixed(3))
      st.setProperty('--sun-x', sunX.toFixed(2))
      st.setProperty('--sun-y', sunY.toFixed(2))
      st.setProperty('--moon-x', moonX.toFixed(2))
      st.setProperty('--moon-y', moonY.toFixed(2))
      st.setProperty('--day-copy', dayCopy.toFixed(3))
      st.setProperty('--night-copy', nightCopy.toFixed(3))
      st.setProperty('--cue', (1 - smooth(0, 0.08, p)).toFixed(3))
      section.dataset.phase = p > 0.41 ? 'night' : 'day'
    }

    const target = () => {
      const total = section.offsetHeight - window.innerHeight
      return clamp(-section.getBoundingClientRect().top / (total || 1))
    }

    // damped scroll: ease the displayed progress toward the real one so the
    // scene glides instead of stepping with each wheel tick
    let shown = target()
    let raf = 0
    const tick = () => {
      const goal = target()
      shown = reduceMotion ? goal : shown + (goal - shown) * 0.12
      if (Math.abs(goal - shown) < 0.0005) shown = goal
      apply(shown)
      raf = shown === goal ? 0 : requestAnimationFrame(tick)
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    apply(shown)
    window.addEventListener('scroll', kick, { passive: true })
    window.addEventListener('resize', kick, { passive: true })

    // mouse parallax: sun, moon and hills drift by different amounts
    let mraf = 0
    const onMove = (e: MouseEvent) => {
      const mx = (e.clientX / window.innerWidth - 0.5) * 2
      const my = (e.clientY / window.innerHeight - 0.5) * 2
      if (mraf) return
      mraf = requestAnimationFrame(() => {
        section.style.setProperty('--mx', mx.toFixed(3))
        section.style.setProperty('--my', my.toFixed(3))
        mraf = 0
      })
    }
    if (!reduceMotion) window.addEventListener('mousemove', onMove, { passive: true })

    // pause the ambient clouds/birds/stars while the hero is off screen
    // (inverted on purpose: without JS the animations simply keep running)
    const io = new IntersectionObserver(([e]) => section.classList.toggle('is-offscreen', !e.isIntersecting))
    io.observe(section)

    // the opening sunrise is pure CSS; any attempt to scroll while it plays (or
    // landing mid-page on reload) jumps straight to the finished hero
    const root = document.documentElement
    const skipIntro = () => root.classList.add('intro-skip')
    const introEvents = ['wheel', 'touchmove', 'keydown'] as const
    if (window.scrollY > 0) skipIntro()
    introEvents.forEach((ev) => window.addEventListener(ev, skipIntro, { passive: true, once: true }))
    const introDone = window.setTimeout(() => {
      introEvents.forEach((ev) => window.removeEventListener(ev, skipIntro))
    }, 2400)

    return () => {
      cancelAnimationFrame(raf)
      cancelAnimationFrame(mraf)
      io.disconnect()
      window.clearTimeout(introDone)
      introEvents.forEach((ev) => window.removeEventListener(ev, skipIntro))
      window.removeEventListener('scroll', kick)
      window.removeEventListener('resize', kick)
      window.removeEventListener('mousemove', onMove)
    }
  }, [])

  return (
    <section ref={sectionRef} className="sky" id="top" data-phase="day">
      <div className="sky-stage">
        <div className="sky-bg sky-bg--day" />
        <div className="sky-bg sky-bg--dusk" />
        <div className="sky-bg sky-bg--night" />
        <div className="sky-bg sky-dawn intro" />

        <svg className="sky-stars" viewBox="0 0 1440 640" preserveAspectRatio="xMidYMid slice" aria-hidden>
          {STARS.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} opacity={s.o} style={{ animationDelay: `${s.d}s` }} />
          ))}
        </svg>
        <ShootingStars />
        <CloudFilters />

        <div className="sun intro" aria-hidden>
          <div className="sun-tint" />
        </div>
        <div className="moon" aria-hidden />

        <Clouds />
        <Birds />
        <Mountains />

        <svg className="horizon intro" viewBox="0 0 1440 260" preserveAspectRatio="none" aria-hidden>
          <path
            className="horizon-hill horizon-hill--day"
            d="M0 120 C 220 60 420 70 640 110 C 860 150 1080 70 1440 90 L1440 260 L0 260 Z"
          />
          <path
            className="horizon-hill horizon-hill--night"
            d="M0 120 C 220 60 420 70 640 110 C 860 150 1080 70 1440 90 L1440 260 L0 260 Z"
          />
          <path className="horizon-wave" d="M0 200 C 360 150 760 150 1060 185 C 1230 205 1340 205 1440 190 L1440 260 L0 260 Z" />
        </svg>

        <div className="hero-copy hero-copy--day">
          <h1 className="hero-title">
            {['Hi,', 'I’m', content.firstName].map((w, i) => (
              <Fragment key={w}>
                <span className="word-mask">
                  <span className="word intro" style={{ '--i': i } as CSSProperties}>
                    {w}
                  </span>
                </span>{' '}
              </Fragment>
            ))}
          </h1>
          <p className="hero-role intro">{content.role}</p>
          <p className="hero-tagline intro">{content.tagline}</p>
          <div className="hero-actions intro">
            <a className="btn btn--solid" href="#work">
              View my work
            </a>
            <a className="btn btn--ghost" href="#contact">
              Contact me
            </a>
          </div>
        </div>

        <div className="hero-copy hero-copy--night">
          <h2 className="hero-title">{content.nightLine}</h2>
          <p className="hero-tagline">{content.nightSub}</p>
          <div className="hero-actions">
            <a className="btn btn--solid" href="#expertise">
              See what I do  →
            </a>
          </div>
        </div>

        <div className="sky-cue" aria-hidden>
          <span className="sky-cue-inner intro">
            <span>Scroll</span>
            <span className="sky-cue-line" />
          </span>
        </div>
      </div>
    </section>
  )
}
