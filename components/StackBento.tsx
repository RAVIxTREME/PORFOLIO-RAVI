import type { CSSProperties } from 'react'
import { TechIcon, type TechIconName } from './icons'

// The stack as four category cards in the Spotlight style: paper cards with
// one red featured card, each tool a tile with its brand-coloured mark.

type Tool = { icon: TechIconName; name: string; color: string }
type Group = { name: string; line: string; tools: Tool[]; hot?: boolean }

const GROUPS: Group[] = [
  {
    name: 'Backend & Database',
    line: 'Building server-side logic and managing data',
    hot: true,

    tools: [
      { icon: 'django', name: 'Django', color: '#44b78b' },
      { icon: 'flask', name: 'Flask', color: '#3babc3' },
      { icon: 'node', name: 'Node.js', color: '#5fa04e' },
      { icon: 'mysql', name: 'MySQL', color: '#4479a1' },
      { icon: 'mongodb', name: 'MongoDB', color: '#47a248' },
      // Restapi frameworkk
      { icon: 'fastapi', name: 'FastAPI', color: '#009688' },
      { icon: 'express', name: 'Express', color: '#8c8c8c' },
    ],
  },
  {
    name: 'Programming',
    line: 'Building logic and bringing ideas to life',
    tools: [
      { icon: 'python', name: 'Python', color: '#3776ab' },
      { icon: 'javascript', name: 'JavaScript', color: '#f7df1e' },

      { icon: 'cpp', name: 'C++', color: '#00599c' },
      { icon: 'c', name: 'C', color: '#fffb00' },
    ],
  },
  {
    name: 'Web Development',
    line: 'Creating interactive websites and applications',
    tools: [
      { icon: 'html5', name: 'HTML5', color: '#e34f26' },
      { icon: 'css3', name: 'CSS3', color: '#1572b6' },
      { icon: 'javascript', name: 'JavaScript', color: '#f7df1e' },
      { icon: 'bootstrap', name: 'Bootstrap', color: '#7952b3' },
      { icon: 'react', name: 'React', color: '#149eca' },
    ],
  },

  {
    name: 'Tools & AI',
    line: 'Developing, managing and shipping projects',
    tools: [
      { icon: 'git', name: 'Git', color: '#f03c2e' },
      { icon: 'github', name: 'GitHub', color: '#8b949e' },
      // { icon: 'vscode', name: 'VS Code', color: '#2f9be6' },
      { icon: 'postman', name: 'Postman', color: '#ff6c37' },
      { icon: 'linux', name: 'Linux', color: '#e8a400' },
      { icon: 'jupyter', name: 'Jupyter', color: '#f37626' },
      { icon: 'numpy', name: 'NumPy', color: '#4dabcf' },
      { icon: 'pandas', name: 'Pandas', color: '#7aa7d9' },
      { icon: 'opencv', name: 'OpenCV', color: '#7c5cf0' },
      { icon: 'scikitlearn', name: 'Scikit-learn', color: '#f7931e' },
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
