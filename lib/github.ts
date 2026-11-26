import { content } from './content'

// Public GitHub data for the "right now" section, fetched on the server and
// cached for a day. Works without a token (60 requests/hour is plenty for a
// daily rebuild); set GITHUB_TOKEN to raise the limit.

export const GITHUB_USER = new URL(content.links.find((l) => l.label === 'GitHub')!.href).pathname.slice(1)

export type Repo = {
  name: string
  fullName: string
  url: string
  description: string | null
  language: string | null
  stars: number
  pushedAt: string
}

type ApiRepo = {
  name: string
  full_name: string
  html_url: string
  description: string | null
  language: string | null
  stargazers_count: number
  pushed_at: string
  fork: boolean
}

type ApiEvent = { type: string; repo: { name: string }; created_at: string }

async function gh<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`https://api.github.com${path}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      },
      next: { revalidate: 86400 },
    })
    return res.ok ? ((await res.json()) as T) : null
  } catch {
    return null
  }
}

const toRepo = (r: ApiRepo): Repo => ({
  name: r.name,
  fullName: r.full_name,
  url: r.html_url,
  description: r.description,
  language: r.language,
  stars: r.stargazers_count,
  pushedAt: r.pushed_at,
})

/** your own repos, most recently pushed first (forks and the profile README repo left out) */
export async function getRecentRepos(limit = 4): Promise<Repo[]> {
  const repos = await gh<ApiRepo[]>(`/users/${GITHUB_USER}/repos?type=owner&sort=pushed&per_page=20`)
  return (repos ?? [])
    .filter((r) => !r.fork && r.name.toLowerCase() !== GITHUB_USER.toLowerCase())
    .slice(0, limit)
    .map(toRepo)
}

// activity that counts as working on someone else's repo
const CONTRIBUTION_EVENTS = new Set([
  'PushEvent',
  'PullRequestEvent',
  'PullRequestReviewEvent',
  'PullRequestReviewCommentEvent',
  'IssuesEvent',
  'IssueCommentEvent',
  'MemberEvent',
])

/**
 * Other people's repos you've been active in lately: direct pushes, PRs,
 * reviews and issues, being added as a collaborator, and upstream projects
 * you forked and then pushed to.
 */
export async function getContributingTo(limit = 4): Promise<Repo[]> {
  const events = (await gh<ApiEvent[]>(`/users/${GITHUB_USER}/events/public?per_page=100`)) ?? []
  const mine = `${GITHUB_USER.toLowerCase()}/`
  const latest = new Map<string, string>()
  const note = (name: string, at: string) => {
    if (!latest.has(name) || latest.get(name)! < at) latest.set(name, at)
  }

  const pushedForks = new Set(
    events.filter((e) => e.type === 'PushEvent' && e.repo.name.toLowerCase().startsWith(mine)).map((e) => e.repo.name.split('/')[1].toLowerCase()),
  )
  for (const e of events) {
    const own = e.repo.name.toLowerCase().startsWith(mine)
    if (!own && CONTRIBUTION_EVENTS.has(e.type)) note(e.repo.name, e.created_at)
    // forked upstream and kept pushing to the fork
    if (e.type === 'ForkEvent' && pushedForks.has(e.repo.name.split('/')[1].toLowerCase())) note(e.repo.name, e.created_at)
  }

  const names = [...latest.entries()].sort((a, b) => (a[1] < b[1] ? 1 : -1)).slice(0, limit)
  const repos = await Promise.all(names.map(([n]) => gh<ApiRepo>(`/repos/${n}`)))
  return repos.filter((r): r is ApiRepo => !!r).map(toRepo)
}
