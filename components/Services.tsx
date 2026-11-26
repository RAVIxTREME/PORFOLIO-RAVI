import type { CSSProperties } from 'react'
import { Eyes } from './Eyes'
import { FactIcon, type FactIconName } from './icons'

type Service = { title: string; blurb: string; icon: FactIconName }

const SERVICES: Service[] = [
  { title: 'Backend & APIs', blurb: 'REST APIs, auth and caching built to hold 400–500 RPM.', icon: 'api' },
  { title: 'Mobile apps', blurb: 'Flutter and React Native, from first screen to the store.', icon: 'phone' },
  { title: 'Deploy & DevOps', blurb: 'Docker, CI/CD and cloud VMs — shipped and kept up.', icon: 'cloud' },
]

const STEPS = [
  { title: 'Understand', blurb: 'What problem, for whom, and what “done” looks like.' },
  { title: 'Design the system', blurb: 'Data model, APIs and the failure cases, on paper first.' },
  { title: 'Build & test', blurb: 'Small, reviewable pieces with the hard paths covered.' },
  { title: 'Ship & monitor', blurb: 'Deploy, watch it in production, and iterate.' },
]

/** what I can help with, plus how a piece of work usually goes */
export function Services() {
  return (
    <>
      <div className="svc">
        <div className="svc-hot reveal">
          <Eyes className="svc-eyes" />
          <p className="svc-kicker">Things I can help you with</p>
          <p className="svc-big">
            Think.
            <br />
            Design.
            <br />
            Build. <span>Ship.</span>
          </p>
          <a className="svc-cta" href="#contact">
            Start a conversation →
          </a>
        </div>
        {SERVICES.map((s, i) => (
          <article key={s.title} className="svc-tile reveal" style={{ '--i': i } as CSSProperties}>
            <span className="svc-icon">
              <FactIcon name={s.icon} />
            </span>
            <h3>{s.title}</h3>
            <p>{s.blurb}</p>
          </article>
        ))}
      </div>

      <ol className="steps">
        {STEPS.map((s, i) => (
          <li key={s.title} className="step reveal" style={{ '--i': i } as CSSProperties}>
            <span className="step-n">{i + 1}</span>
            <h3>{s.title}</h3>
            <p>{s.blurb}</p>
            {i === STEPS.length - 1 && (
              <span className="step-flag" aria-hidden>
                <FactIcon name="award" />
              </span>
            )}
          </li>
        ))}
      </ol>
    </>
  )
}
