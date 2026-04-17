import { config } from '../config.js'

const BASE = 'https://api.github.com'

function authHeaders() {
  return {
    'Authorization': `Bearer ${config.github.token}`,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  }
}

function repoCoords(args: Record<string, unknown>) {
  return {
    owner: (args.owner as string | undefined) ?? config.github.owner,
    repo: (args.repo as string | undefined) ?? config.github.repo,
  }
}

async function ghFetch(path: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(`${BASE}${path}`, { ...init, headers: authHeaders() })
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${await res.text()}`)
  return res.json()
}

export async function executeGithub(method: string, args: Record<string, unknown>): Promise<unknown> {
  const { owner, repo } = repoCoords(args)

  switch (method) {
    case 'list_issues':
      return ghFetch(`/repos/${owner}/${repo}/issues`)

    case 'create_issue':
      return ghFetch(`/repos/${owner}/${repo}/issues`, {
        method: 'POST',
        body: JSON.stringify({ title: args.title, body: args.body ?? '' }),
      })

    case 'close_issue':
      return ghFetch(`/repos/${owner}/${repo}/issues/${args.issue_number}`, {
        method: 'PATCH',
        body: JSON.stringify({ state: 'closed' }),
      })

    default:
      throw new Error(`Unknown GitHub method: ${method}`)
  }
}
