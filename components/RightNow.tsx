import { getContributingTo, getRecentRepos, GITHUB_USER, type Repo } from '@/lib/github'

// language dot colours (GitHub's own linguist colours for the ones that turn up)
const LANG: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Python: '#3572a5',
  Dart: '#00b4ab',
  'Jupyter Notebook': '#da5b0b',
  Go: '#00add8',
  Rust: '#dea584',
  Java: '#b07219',
  Kotlin: '#a97bff',
  HTML: '#e34c26',
  CSS: '#663399',
  Shell: '#89e051',
}

const date = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

function RepoCard({ repo, showOwner }: { repo: Repo; showOwner?: boolean }) {
  const [owner, name] = repo.fullName.split('/')
  return (
    <a className="repo reveal" href={repo.url} target="_blank" rel="noreferrer">
      <span className="repo-name">
        {showOwner && <span className="repo-owner">{owner} / </span>}
        {name}
      </span>
      {repo.description && <span className="repo-desc">{repo.description}</span>}
      <span className="repo-meta">
        {repo.language && (
          <span>
            <i style={{ background: LANG[repo.language] ?? 'var(--ink-soft)' }} />
            {repo.language}
          </span>
        )}
        {repo.stars > 0 && <span>★ {repo.stars}</span>}
        <span>pushed {date(repo.pushedAt)}</span>
      </span>
    </a>
  )
}

/** what's on the workbench: recently pushed repos and other projects contributed to */
export async function RightNow() {
  const [recent, contributing] = await Promise.all([getRecentRepos(4), getContributingTo(4)])
  if (recent.length === 0 && contributing.length === 0) return null

  return (
    <div className="now-grid">
      {recent.length > 0 && (
        <div>
          <h3 className="now-label">
            <span className="now-pulse" aria-hidden /> Recently shipping
          </h3>
          <div className="repos">
            {recent.map((r) => (
              <RepoCard key={r.fullName} repo={r} />
            ))}
          </div>
        </div>
      )}
      {contributing.length > 0 && (
        <div>
          <h3 className="now-label">Contributing to</h3>
          <div className="repos">
            {contributing.map((r) => (
              <RepoCard key={r.fullName} repo={r} showOwner />
            ))}
          </div>
        </div>
      )}
      <p className="now-foot">
        Live from{' '}
        <a href={`https://github.com/${GITHUB_USER}`} target="_blank" rel="noreferrer">
          github.com/{GITHUB_USER}
        </a>{' '}
        · refreshed daily
      </p>
    </div>
  )
}
