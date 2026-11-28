import type { CSSProperties } from 'react'
import { Eyes } from './Eyes'
import { FactIcon, type FactIconName } from './icons'

type Service = { title: string; blurb: string; icon: FactIconName }

const SERVICES: Service[] = [
  { title: 'Python Development', blurb: 'Scripts, automation and applications that save time and solve real problems.', icon: 'api' },
  { title: 'Web Development', blurb: 'Fast, responsive websites and web apps that work well on every screen.', icon: 'phone' },
  { title: 'Programming Languages', blurb: 'Ravix, my own statically typed interpreted language (in development), built to understand how languages really work.', icon: 'cloud' },
  { title: 'AI & Machine Learning', blurb: 'Turning data into insight, with intelligent features from computer vision to smart tools.', icon: 'api' },
]

const STEPS = [
  { title: 'Python Development', blurb: 'Building applications, automating tasks, and exploring creative solutions with Python.', icon: 'api' },
  { title: 'Web Development', blurb: 'Creating responsive websites and interactive applications with modern web technologies.', icon: 'phone' },
  { title: 'Programming Languages', blurb: 'Developing Ravix, my own statically typed interpreted language, and exploring how languages work behind the scenes.', icon: 'cloud' },
  { title: 'AI & Machine Learning', blurb: 'Exploring artificial intelligence and building projects that make technology smarter.', icon: 'api' },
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
