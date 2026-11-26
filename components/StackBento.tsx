import type { CSSProperties } from 'react'
import { TechIcon, type TechIconName } from './icons'

// The stack as four category cards in the Spotlight style: paper cards with
// one red featured card, each tool a tile with its brand-coloured mark.

type Tool = { icon: TechIconName; name: string; color: string }
type Group = { name: string; line: string; tools: Tool[]; hot?: boolean }

const GROUPS: Group[] = [
  {
    name: 'Backend',
    line: 'APIs that hold up under load',
    hot: true,
    tools: [
      { icon: 'node', name: 'Node.js', color: '#5fa04e' },
      { icon: 'typescript', name: 'TypeScript', color: '#3178c6' },
      { icon: 'postgres', name: 'PostgreSQL', color: '#4169e1' },
      { icon: 'redis', name: 'Redis', color: '#ff4438' },
      { icon: 'mongodb', name: 'MongoDB', color: '#47a248' },
    ],
  },
  {
    name: 'Infra',
    line: 'ship it, keep it up',
    tools: [
      { icon: 'docker', name: 'Docker', color: '#2496ed' },
      { icon: 'aws', name: 'AWS', color: '#ff9900' },
      { icon: 'linux', name: 'Linux', color: '#e8a400' },
      { icon: 'git', name: 'Git', color: '#f03c2e' },
    ],
  },
  {
    name: 'Mobile',
    line: 'in people’s pockets',
    tools: [
      { icon: 'flutter', name: 'Flutter', color: '#02569b' },
      { icon: 'dart', name: 'Dart', color: '#0175c2' },
      { icon: 'react', name: 'React Native', color: '#149eca' },
      { icon: 'firebase', name: 'Firebase', color: '#dd2c00' },
      { icon: 'supabase', name: 'Supabase', color: '#3fcf8e' },
    ],
  },
  {
    name: 'Data & AI',
    line: 'making sense of it',
    tools: [
      { icon: 'python', name: 'Python', color: '#3776ab' },
      { icon: 'flask', name: 'Flask', color: '#3babc3' },
      { icon: 'jupyter', name: 'Jupyter', color: '#f37626' },
    ],
  },
]

export function StackBento() {
  return (
    <div className="bento">
      {GROUPS.map((g, gi) => (
        <section
          key={g.name}
          className={`bento-card reveal${g.hot ? ' bento-card--hot' : ''}`}
          style={{ '--gi': gi } as CSSProperties}
        >
          <header className="bento-head">
            <span className="bento-idx">{String(gi + 1).padStart(2, '0')}</span>
            <h3 className="bento-name">{g.name}</h3>
            <p className="bento-line">{g.line}</p>
          </header>
          <ul className="bento-tools">
            {g.tools.map((t) => (
              <li key={t.name} className="tool" style={{ '--brand': t.color } as CSSProperties}>
                <span className="tool-icon">
                  <TechIcon name={t.icon} />
                </span>
                <span className="tool-name">{t.name}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
