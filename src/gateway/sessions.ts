import type { Context } from 'hono'
import { getSessionLog } from '../audit/logger.js'

export function handleSession(c: Context) {
  const sessionId = c.req.param('id')
  const entries = getSessionLog(sessionId)

  if (!entries.length) return c.json({ error: 'session not found' }, 404)

  const outcomes = entries.reduce<Record<string, number>>((acc, e) => {
    acc[e.outcome] = (acc[e.outcome] ?? 0) + 1
    return acc
  }, {})

  return c.json({
    sessionId,
    startedAt: entries[0].calledAt,
    endedAt: entries[entries.length - 1].decidedAt,
    totalCalls: entries.length,
    outcomes,
    toolCalls: entries.map((e) => ({
      requestId: e.requestId,
      tool: e.tool,
      risk: e.risk,
      outcome: e.outcome,
      reason: e.reason,
      calledAt: e.calledAt,
      decidedAt: e.decidedAt,
    })),
  })
}
