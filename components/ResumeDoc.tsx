import type { ReactNode } from 'react'
import { content } from '@/lib/content'
import { resume, type ResumeEntry, type ResumeRow } from '@/lib/resume'

// the homepage preview sits inside a link, and links can't nest
function A({ href, plain, children }: { href: string; plain: boolean; children: ReactNode }) {
  return plain ? <span>{children}</span> : <a href={href}>{children}</a>
}

function Rows({ rows }: { rows: ResumeRow[] }) {
  if (!rows.length) return null
  return (
    <dl className="rdoc-skills">
      {rows.map((r) => (
        <div key={r.label}>
          <dt>{r.label}:</dt> <dd>{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Bullets({ items, className }: { items: string[]; className?: string }) {
  if (!items.length) return null
  return (
    <ul className={className}>
      {items.map((b) => (
        <li key={b}>{b}</li>
      ))}
    </ul>
  )
}

function Entry({ e }: { e: ResumeEntry }) {
  return (
    <div className="rdoc-item">
      <div className="rdoc-row">
        <h3>
          {e.title}
          {e.subtitle && (
            <>
              {' '}
              — <span>{e.subtitle}</span>
            </>
          )}
        </h3>
        {e.meta && <p className="rdoc-when">{e.meta}</p>}
      </div>
      <Rows rows={e.rows} />
      {e.notes.map((n) => (
        <p key={n} className="rdoc-desc">
          <em>{n}</em>
        </p>
      ))}
      <Bullets items={e.bullets} />
    </div>
  )
}

/**
 * The résumé as one page in the site's style, from lib/resume (generated from
 * the PDF). Full size on /resume, shrunk as a preview on the homepage.
 */
export function ResumeDoc({ preview = false }: { preview?: boolean }) {
  // the homepage preview mustn't add a second h1 to the page
  const Name = preview ? 'p' : 'h1'
  return (
    <article className="rdoc">
      <header className="rdoc-head">
        <Name className="rdoc-name">{resume.name}</Name>
        <ul className="rdoc-contact">
          {/* where you're based is set site-wide in lib/content, not taken from the PDF */}
          <li>{content.location.split(',').slice(0, 2).join(',')}</li>
          {resume.email && (
            <li>
              <A href={`mailto:${resume.email}`} plain={preview}>
                {resume.email}
              </A>
            </li>
          )}
          {resume.links.map((l) => (
            <li key={l.href}>
              <A href={l.href} plain={preview}>
                {l.label}
              </A>
            </li>
          ))}
        </ul>
      </header>

      {resume.sections.map((s) => (
        <section key={s.title} className="rdoc-sec">
          <h2>{s.title}</h2>
          <Rows rows={s.rows} />
          {s.notes.map((n) => (
            <p key={n} className="rdoc-desc">
              {n}
            </p>
          ))}
          {s.entries.map((e) => (
            <Entry key={`${e.title}${e.subtitle}`} e={e} />
          ))}
          <Bullets items={s.bullets} className="rdoc-list" />
        </section>
      ))}
    </article>
  )
}
