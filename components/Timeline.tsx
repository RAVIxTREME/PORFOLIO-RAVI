import type { CSSProperties, ReactNode } from 'react'
import { content } from '@/lib/content'
import { FactIcon } from './icons'

// numbers worth a second glance ("5K+", "50%", "400–500 RPM") get highlighted
const METRIC = /(\d[\d,.]*(?:–\d[\d,.]*)?\s?(?:K\+|k\+|\+|%|\s?RPM)|nearly \d+%)/g

function withMetrics(text: string): ReactNode[] {
  return text.split(METRIC).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="tl-metric">
        {part}
      </mark>
    ) : (
      part
    ),
  )
}

const initials = (name: string) =>
  name
    .replace(/(Pvt\.|Ltd\.|Private|Limited)/g, '')
    .split(/\s+/)
    .filter((w) => /[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

type Item = {
  key: string
  period: string
  title: string
  org: string
  where: string
  bullets: string[]
  current: boolean
  edu: boolean
  logo?: string
}

/**
 * Experience as a vertical timeline: a spine down the middle that fills red as
 * you scroll (TimelineProgress drives --tp), cards alternating either side on
 * wide screens, a single column on phones. Education closes it off.
 */
export function Timeline() {
  const items: Item[] = [
    ...content.experience.map((r) => ({
      key: r.company,
      period: r.period,
      title: r.title,
      org: r.company,
      where: r.location,
      bullets: r.bullets,
      current: /present/i.test(r.period),
      edu: false,
    })),
    ...content.education.map((e, j) => ({
      key: `edu-${j}`,
      period: e.period,
      title: e.degree,
      org: e.school,
      where: '',
      bullets: e.grade ? [`Grade: ${e.grade}`] : [],
      current: /present/i.test(e.period),
      edu: true,
      logo: e.logo,
    })),
  ]

  return (
    <ol className="roles tl">
      <li className="tl-rail" role="presentation" aria-hidden>
        <span className="roles-dot" />
      </li>
      {items.map((it, i) => (
        <li
          key={it.key}
          className={`tl-item reveal${it.current ? ' tl-item--now' : ''}${it.edu ? ' tl-item--edu' : ''}`}
          style={{ '--i': i } as CSSProperties}
        >
          <span className="tl-node" aria-hidden>
            {it.edu ? <FactIcon name="study" /> : <span>{String(content.experience.length - i).padStart(2, '0')}</span>}
          </span>
          <article className="tl-card">
            <header className="tl-head">
              <span className="tl-logo" aria-hidden>
                {it.logo ? <img src={it.logo} alt="" /> : initials(it.org)}
              </span>
              <div className="tl-heading">
                <h3 className="tl-title">{it.title}</h3>
                <p className="tl-org">{it.org}</p>
              </div>
            </header>
            <div className="tl-meta">
              <span className="tl-period">
                {it.current && <i className="tl-live" aria-hidden />}
                {it.period}
              </span>
              <span className="tl-where">
                <FactIcon name={it.edu ? 'study' : 'pin'} />
                {it.edu ? 'Education' : it.where}
              </span>
            </div>
            {it.bullets.length > 0 && (
              <ul className="tl-bullets">
                {it.bullets.map((b) => (
                  <li key={b}>{withMetrics(b)}</li>
                ))}
              </ul>
            )}
          </article>
        </li>
      ))}
    </ol>
  )
}