import { GITHUB_USER as USER } from '@/lib/github'

type Day = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }

async function getContributions(): Promise<{ days: Day[]; total: number } | null> {
  try {
    // public, key-free mirror of the GitHub contribution calendar; refreshed daily
    const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`, {
      next: { revalidate: 86400 },
    })
    if (!res.ok) return null
    const data = (await res.json()) as { total: { lastYear: number }; contributions: Day[] }
    return { days: data.contributions, total: data.total.lastYear }
  } catch {
    return null
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** last year of GitHub contributions as a week-by-day grid in the site's red */
export async function GithubGraph() {
  const data = await getContributions()
  if (!data || data.days.length === 0) return null

  // pad the front so the first column starts on a Sunday, like GitHub's own
  const firstDow = new Date(`${data.days[0].date}T00:00:00Z`).getUTCDay()
  const cells: (Day | null)[] = [...Array<null>(firstDow).fill(null), ...data.days]
  const weeks = Math.ceil(cells.length / 7)

  // month labels above the first week that starts in each month
  const labels: { col: number; text: string }[] = []
  for (let w = 0; w < weeks; w++) {
    const day = cells[w * 7] ?? cells[w * 7 + 6]
    if (!day) continue
    const m = new Date(`${day.date}T00:00:00Z`).getUTCMonth()
    if (labels.at(-1)?.text !== MONTHS[m] && (w === 0 || new Date(`${day.date}T00:00:00Z`).getUTCDate() <= 7)) {
      labels.push({ col: w, text: MONTHS[m] })
    }
  }

  const busiest = data.days.reduce((a, b) => (b.count > a.count ? b : a))

  return (
    <div className="gh reveal">
      <div className="gh-head">
        <p className="gh-title">
          <strong>{data.total.toLocaleString('en-IN')}</strong> contributions in the last year
        </p>
        <a className="gh-link" href={`https://github.com/${USER}`} target="_blank" rel="noreferrer">
          @{USER} ↗
        </a>
      </div>
      <div className="gh-scroll">
        <div className="gh-grid" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }}>
          {labels.map((l) => (
            <span key={`${l.col}-${l.text}`} className="gh-month" style={{ gridColumn: l.col + 1 }}>
              {l.text}
            </span>
          ))}
          {cells.map((d, i) => (
            <span
              key={i}
              className={`gh-cell gh-l${d?.level ?? 'x'}`}
              style={{ gridColumn: Math.floor(i / 7) + 1, gridRow: (i % 7) + 2 }}
              title={d ? `${d.count} contribution${d.count === 1 ? '' : 's'} on ${d.date}` : undefined}
            />
          ))}
        </div>
      </div>
      <div className="gh-foot">
        <p>
          Busiest day: {busiest.count} contributions on{' '}
          {new Date(`${busiest.date}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </p>
        <p className="gh-legend" aria-hidden>
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <i key={l} className={`gh-cell gh-l${l}`} />
          ))}
          <span>More</span>
        </p>
      </div>
    </div>
  )
}
