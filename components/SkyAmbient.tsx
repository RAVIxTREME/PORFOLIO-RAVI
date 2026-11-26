import type { CSSProperties } from 'react'

// Ambient scenery for the sky hero: noise-rendered clouds, fractal mountain
// ranges, flocks of birds and night-time shooting stars. All motion is CSS;
// the scroll scene's vars (--p, --night-o, --stars-o) fade and shift it.

// deterministic PRNG so server and client render identical shapes
function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) & 0x7fffffff
    return s / 0x7fffffff
  }
}

/* ------------------------------------------------------------------ clouds
   Each cloud is three soft blobs (body, shade, underside) pushed through an
   SVG turbulence + displacement filter, which tears the edges into wisps.
   A day set and a night set share shapes and timing and cross-fade. */

type Cloud = { top: number; scale: number; dur: number; delay: number; seed: number }

const CLOUDS: Cloud[] = [
  { top: 4, scale: 0.9, dur: 210, delay: -30, seed: 3 },
  { top: 16, scale: 0.6, dur: 260, delay: -150, seed: 11 },
  { top: 2, scale: 0.75, dur: 240, delay: -95, seed: 27 },
  { top: 26, scale: 0.5, dur: 300, delay: -220, seed: 42 },
  { top: 10, scale: 1.05, dur: 190, delay: -160, seed: 58 },
]

// filter settings per blob: blur, noise frequency, octaves, displacement
const BLOBS = [
  { key: 'body', blur: 14, freq: 0.012, oct: 4, scale: 160 },
  { key: 'shade', blur: 26, freq: 0.012, oct: 3, scale: 140 },
  { key: 'under', blur: 22, freq: 0.014, oct: 2, scale: 60 },
] as const

export function CloudFilters() {
  return (
    <svg className="cloud-defs" width="0" height="0" aria-hidden>
      <defs>
        {CLOUDS.map((c) =>
          BLOBS.map((b) => (
            <filter key={`${c.seed}-${b.key}`} id={`cloud-${c.seed}-${b.key}`} x="-60%" y="-90%" width="220%" height="280%">
              <feGaussianBlur in="SourceGraphic" stdDeviation={b.blur} result="soft" />
              <feTurbulence type="fractalNoise" baseFrequency={b.freq} numOctaves={b.oct} seed={c.seed} result="noise" />
              <feDisplacementMap in="soft" in2="noise" scale={b.scale} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          )),
        )}
      </defs>
    </svg>
  )
}

function CloudSet({ time }: { time: 'day' | 'night' }) {
  return (
    <div className={`cloudset cloudset--${time}`} aria-hidden>
      {CLOUDS.map((c) => (
        <div
          key={c.seed}
          className="rcloud sky-anim"
          style={
            {
              top: `${c.top}%`,
              animationDuration: `${c.dur}s`,
              animationDelay: `${c.delay}s`,
              '--s': c.scale,
              // where the drift would have it on load; used when motion is reduced
              '--x': `${(-45 + 160 * ((-c.delay % c.dur) / c.dur)).toFixed(1)}vw`,
            } as CSSProperties
          }
        >
          {BLOBS.map((b) => (
            <span key={b.key} className={`rcloud-${b.key}`} style={{ filter: `url(#cloud-${c.seed}-${b.key})` }} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function Clouds() {
  return (
    <div className="rclouds">
      <CloudSet time="day" />
      <CloudSet time="night" />
    </div>
  )
}

/* --------------------------------------------------------------- mountains
   Fractal ridgelines (midpoint displacement), three ranges deep. Farther
   ranges are paler and hazier, with mist pooling between them. */

const W = 1440
const H = 320

function ridge(seed: number, base: number, amp: number, rough: number, levels = 8) {
  const r = rng(seed)
  const n = 2 ** levels
  const ys = new Array<number>(n + 1)
  ys[0] = base - r() * amp * 0.5
  ys[n] = base - r() * amp * 0.5
  let step = n
  let spread = amp
  while (step > 1) {
    const half = step / 2
    for (let i = half; i < n; i += step) {
      ys[i] = (ys[i - half] + ys[i + half]) / 2 + (r() - 0.5) * spread
    }
    spread *= rough
    step = half
  }
  for (let i = 0; i <= n; i++) ys[i] = Math.min(H, Math.max(8, ys[i]))
  const pts = ys.map((y, i) => `${((i / n) * W).toFixed(1)} ${y.toFixed(1)}`)
  return { d: `M0 ${H} L${pts.join(' L')} L${W} ${H} Z`, ys }
}

// sink: how far each range drops (viewBox units) by the end of the scroll,
// matching the .range--* transforms in CSS
const RANGES = [
  { key: 'far', sink: 12, ...ridge(7, 195, 115, 0.56) },
  { key: 'mid', sink: 26, ...ridge(19, 205, 130, 0.54) },
  { key: 'near', sink: 42, ...ridge(31, 250, 90, 0.5) },
] as const

const heightAt = (ys: number[], x: number) => {
  const f = (Math.min(W, Math.max(0, x)) / W) * (ys.length - 1)
  const i = Math.floor(f)
  const j = Math.min(ys.length - 1, i + 1)
  return ys[i] + (ys[j] - ys[i]) * (f - i)
}

/** the visible skyline (topmost ridge) at x, in viewBox units, at scroll p */
export const skylineAt = (x: number, p: number) =>
  Math.min(...RANGES.map((r) => heightAt(r.ys as number[], x) + r.sink * p))

// the hiker's goal: the highest point of the skyline near the middle, so it
// stays on screen even where the sides are cropped on phones
export const SUMMIT_X = (() => {
  let best = 620
  for (let x = 620; x <= 820; x += 2) if (skylineAt(x, 1) < skylineAt(best, 1)) best = x
  return best
})()

export const MOUNTAIN_VIEWBOX = { W, H }

export function Mountains() {
  return (
    <svg className="mountains" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs>
        {RANGES.map((m) => (
          <RangeGradients key={m.key} id={m.key} />
        ))}
        <linearGradient id="lamp" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff6d8" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
      </defs>
      {RANGES.map((m, i) => (
        <g key={m.key} className={`range range--${m.key}`}>
          <path className="range-day" d={m.d} fill={`url(#rg-${m.key}-day)`} />
          <path className="range-night" d={m.d} fill={`url(#rg-${m.key}-night)`} />
          {i < RANGES.length - 1 && <rect className="mist" x="0" y={170 + i * 55} width={W} height="90" fill="url(#mist)" />}
        </g>
      ))}

      {/* planted on the summit when the hiker arrives; SkyHero positions it */}
      <g data-summit-flag transform={`translate(${SUMMIT_X} ${skylineAt(SUMMIT_X, 0).toFixed(1)})`}>
        <g className="summit-flag">
          <line x1="0" y1="0" x2="0" y2="-24" />
          <path className="summit-flag-cloth" d="M0 -24 L13 -20.5 L0 -17 Z" />
        </g>
      </g>

      <Hiker />
    </svg>
  )
}

/* ------------------------------------------------------------------ hiker
   A filled silhouette facing right with his feet at the origin, ~22 viewBox
   units tall. Limbs are jointed groups (hip → knee, shoulder → elbow) that
   SkyHero rotates each frame to walk him along the skyline. */

// a limb segment hanging straight down from its joint: width w at the joint
// tapering to w2 over length len, with rounded ends
const limb = (w: number, w2: number, len: number) =>
  `M${-w / 2} 0 Q0 ${-w * 0.6} ${w / 2} 0 L${w2 / 2} ${len} Q0 ${len + w2 * 0.6} ${-w2 / 2} ${len} Z`

export const HIKER_RIG = { hipY: -11.3, thigh: 5.5, shin: 5.3, shoulder: [0.5, -17] as const, upperArm: 3.5 }

function Leg({ id }: { id: 'a' | 'b' }) {
  return (
    <g data-hiker-thigh={id}>
      <path d={limb(2.3, 1.6, HIKER_RIG.thigh)} />
      <g data-hiker-shin={id} transform={`translate(0 ${HIKER_RIG.thigh})`}>
        <path d={limb(1.6, 1.15, HIKER_RIG.shin)} />
        {/* boot */}
        <path d={`M-0.85 ${HIKER_RIG.shin - 0.7} L-0.9 ${HIKER_RIG.shin + 0.55} L2.1 ${HIKER_RIG.shin + 0.55} Q2.2 ${HIKER_RIG.shin - 0.2} 1.1 ${HIKER_RIG.shin - 0.5} L0.6 ${HIKER_RIG.shin - 0.9} Z`} />
      </g>
    </g>
  )
}

function Arm({ id, pole }: { id: 'a' | 'b'; pole?: boolean }) {
  return (
    <g data-hiker-upper={id}>
      <path d={limb(1.5, 1.1, HIKER_RIG.upperArm)} />
      <g data-hiker-fore={id} transform={`translate(0 ${HIKER_RIG.upperArm})`}>
        <path d={limb(1.1, 0.9, 3.1)} />
        <circle cx="0" cy="3.3" r="0.65" />
        {pole && <line className="hiker-pole" x1="0" y1="2.4" x2="0" y2="12.5" />}
      </g>
    </g>
  )
}

function Hiker() {
  const [sx, sy] = HIKER_RIG.shoulder
  return (
    <g className="hiker" data-hiker>
      <g data-hiker-face>
        <g data-hiker-lean>
          <g data-hiker-bob>
            <polygon className="hiker-lamp" points="2.6,-19.8 46,-30 46,-10" fill="url(#lamp)" />
            {/* far-side limbs first so they sit behind the body */}
            <g transform={`translate(0 ${HIKER_RIG.hipY})`} className="hiker-far">
              <Leg id="b" />
            </g>
            <g transform={`translate(${sx} ${sy})`} className="hiker-far">
              <Arm id="b" />
            </g>
            {/* backpack with a bedroll on top */}
            <rect x="-3.9" y="-18.2" width="3.1" height="6.6" rx="1" />
            <rect x="-4.1" y="-19.4" width="3.6" height="1.5" rx="0.75" />
            {/* torso, neck, head and cap */}
            <path d="M-1.35 -10.6 L1.35 -10.6 L1.85 -17.1 Q0.6 -18.3 -1.05 -17.8 Z" />
            <path d="M0.15 -18 L1.05 -18 L1.15 -18.9 L0.25 -18.9 Z" />
            <circle cx="1.05" cy="-20.1" r="1.45" />
            <path d="M-0.5 -20.6 Q1 -22.3 2.5 -20.7 L3.6 -20.5 L3.5 -20.1 L-0.5 -20.1 Z" />
            <g transform={`translate(0 ${HIKER_RIG.hipY})`}>
              <Leg id="a" />
            </g>
            <g transform={`translate(${sx} ${sy})`}>
              <Arm id="a" pole />
            </g>
            <circle className="hiker-lamp-dot" cx="2.55" cy="-20.2" r="0.75" />
          </g>
        </g>
      </g>
    </g>
  )
}

// colours top → base for each range; the base fades toward the haze
const RANGE_COLORS: Record<string, { day: [string, string]; night: [string, string] }> = {
  far: { day: ['#c73a44', '#d9626a'], night: ['#2a2856', '#3a3870'] },
  mid: { day: ['#a3202b', '#bd3b45'], night: ['#1e1d42', '#2b2a58'] },
  near: { day: ['#7c0f19', '#94202a'], night: ['#151431', '#1e1d40'] },
}

function RangeGradients({ id }: { id: string }) {
  const c = RANGE_COLORS[id]
  return (
    <>
      {(['day', 'night'] as const).map((t) => (
        <linearGradient key={t} id={`rg-${id}-${t}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.25" stopColor={c[t][0]} />
          <stop offset="1" stopColor={c[t][1]} />
        </linearGradient>
      ))}
    </>
  )
}

/* ------------------------------------------------------------------ birds */

type Flock = { top: number; scale: number; dur: number; delay: number; reverse?: boolean; birds: [number, number][] }

// bird offsets within a flock, in px, before the flock's scale
const FLOCKS: Flock[] = [
  {
    top: 16,
    scale: 1,
    dur: 34,
    delay: -8,
    birds: [
      [0, 0],
      [-34, 16],
      [-62, 34],
      [-30, -14],
      [-58, -30],
      [-96, 6],
    ],
  },
  {
    top: 30,
    scale: 0.6,
    dur: 52,
    delay: -30,
    reverse: true,
    birds: [
      [0, 0],
      [-30, 14],
      [-26, -16],
      [-60, 4],
    ],
  },
]

export function Birds() {
  return (
    <div className="birds" aria-hidden>
      {FLOCKS.map((f, i) => (
        <div
          key={i}
          className={`flock sky-anim${f.reverse ? ' flock--reverse' : ''}`}
          style={{ top: `${f.top}%`, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` } as CSSProperties}
        >
          <div className="flock-bob sky-anim" style={{ scale: `${f.scale}` }}>
            {f.birds.map(([x, y], j) => (
              <svg
                key={j}
                className="bird sky-anim"
                viewBox="0 0 40 16"
                style={{ left: x, top: y, animationDelay: `${(j * 0.13).toFixed(2)}s` } as CSSProperties}
              >
                <path d="M0 5Q10-1 20 9Q30-1 40 5Q30 3 20 13Q10 3 0 5Z" />
              </svg>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function ShootingStars() {
  return (
    <div className="shooting" aria-hidden>
      <span className="shoot sky-anim" style={{ top: '12%', left: '18%', animationDelay: '1.5s' }} />
      <span className="shoot sky-anim" style={{ top: '6%', left: '52%', animationDelay: '6.2s' }} />
      <span className="shoot sky-anim" style={{ top: '22%', left: '34%', animationDelay: '10.4s' }} />
    </div>
  )
}
