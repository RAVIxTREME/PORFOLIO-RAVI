import { CommandPalette } from '@/components/CommandPalette'
import { Connect } from '@/components/Connect'
import { ContactReveal } from '@/components/ContactReveal'
import { DragChip } from '@/components/DragChip'
import { GithubGraph } from '@/components/GithubGraph'
import { Timeline } from '@/components/Timeline'
import { TimelineProgress } from '@/components/TimelineProgress'
import { FactIcon } from '@/components/icons'
import { IdCard } from '@/components/IdCard'
import { Nav } from '@/components/Nav'
import { PosterCard } from '@/components/PosterCard'
import { ResumeDoc } from '@/components/ResumeDoc'
import { Reveals } from '@/components/Reveals'
import { Robot } from '@/components/Robot'
import { RightNow } from '@/components/RightNow'
import { Services } from '@/components/Services'
import { SkyHero } from '@/components/SkyHero'
import { StackBento } from '@/components/StackBento'
import Link from 'next/link'
import { content } from '@/lib/content'
import { resume } from '@/lib/resume'

// slight alternating lean on the poster cards; they straighten on hover
const POSTER_TILTS = [-1.2, 1, -0.6, 1.4, -1]

export default function Home() {

  return (
    <>
      <Nav />
      <Reveals />
      <CommandPalette />
      <Robot />
      <TimelineProgress />
      <ContactReveal />
      <main>
        <SkyHero />

        <section className="section about" id="about">
          <div className="container about-grid">
            <div className="reveal about-card">
              <IdCard />
            </div>
            <div className="reveal">
              <span className="chip">Hello!</span>
              <h2 className="section-title">
                A little <em>about me</em>
              </h2>
              <p className="section-lead">{content.bio}</p>
              <ul className="badges">
                {content.stack.map((s) => (
                  <DragChip key={s.name} name={s.name} icon={s.icon} color={s.color} />
                ))}
              </ul>
              <ul className="facts">
                {content.facts.map((f) => (
                  <li key={f.text}>
                    <span className="fact-icon">
                      <FactIcon name={f.icon} />
                    </span>
                    {f.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="section services" id="services">
          <div className="container">
            <div className="section-head reveal">
              <span className="chip">Services</span>
              <h2 className="section-title">
  Things I love to <em>build</em>
</h2>
<p className="section-lead">Turning ideas into practical projects through code, creativity, and continuous learning.</p>
            </div>
            <Services />
          </div>
        </section>

        <section className="section stack" id="stack">
          <div className="container">
            <div className="section-head reveal">
              <span className="chip">Toolbox</span>
              <h2 className="section-title">
                What I <em>build with</em>
              </h2>
            </div>
            <StackBento />
          </div>
        </section>

        <section className="section work" id="work">
          <p className="work-ghost" aria-hidden>
            Projects
          </p>
          <div className="container">
            <div className="section-head reveal">
              <span className="chip">Selected work</span>
              <h2 className="section-title">
                Things I&apos;ve <em>built</em>
              </h2>
            </div>
            <p className="play-hint play-hint--work">pick them up · tap to flip · read the case study</p>
            <div className="posters">
              {content.projects.map((p, i) => (
                <PosterCard key={p.slug} project={p} index={i} tilt={POSTER_TILTS[i % POSTER_TILTS.length]} />
              ))}
            </div>
          </div>
        </section>

        <section className="section now" id="now">
          <div className="container">
            <div className="section-head reveal">
              <span className="chip">Right now</span>
              <h2 className="section-title">
                On the <em>workbench</em>
              </h2>
              <p className="section-lead">What I&apos;ve been pushing to lately, pulled live from GitHub.</p>
            </div>
            <GithubGraph />
            <RightNow />
          </div>
        </section>

        <section className="section experience" id="experience">
          <div className="container">
            <div className="section-head reveal">
              <span className="chip">Experience</span>
              <h2 className="section-title">
                Where I&apos;ve been <em>shipping</em>
              </h2>
            </div>
            <Timeline />
          </div>
        </section>

        <section className="section resume" id="resume">
          <div className="container resume-grid">
            <div className="reveal">
              <span className="chip">Resume</span>
              <h2 className="section-title">
                The whole story, <em>on one page</em>
              </h2>
              <p className="section-lead">
                The whole story, on one page Education, skills, experience, projects and achievements in one PDF — the format that fits in an inbox.
              </p>
              <div className="resume-actions">
                {resume.pdf && (
                  <a className="btn btn--red" href={resume.pdf} download>
                    Download PDF
                  </a>
                )}
                <Link className="btn btn--line" href="/resume">
                  View full resume →
                </Link>
              </div>
            </div>
            <Link href="/resume" className="resume-preview reveal" aria-label="Open the full résumé">
              <div className="resume-sheet" aria-hidden>
                <ResumeDoc preview />
              </div>
            </Link>
          </div>
        </section>

        <section className="contact" id="contact">
          <div className="contact-moon" aria-hidden />
          <Connect />
          <figure className="quote reveal">
            <blockquote>
              <p>Today I build the basics. Tomorrow, the AI.</p>
            </blockquote>
            <figcaption>— Ravi Bhosale</figcaption>
          </figure>
          <footer className="footer">
            <span>
              © {new Date().getFullYear()} {content.name}. All rights reserved.
            </span>
            <span>Designed and built by <a href="https://github.com/RAVIxTREME" target="_blank" rel="noopener noreferrer">Ravi Bhosale</a></span>
          </footer>
        </section>
      </main>
    </>
  )
}
