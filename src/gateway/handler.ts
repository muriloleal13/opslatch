import type { Context } from 'hono'
import { z } from 'zod'
import { randomUUID } from 'crypto'
import { classify } from '../policy/classifier.js'
import { decide } from '../policy/rules.js'
import { createPending, resolveApproval, cancelPending } from '../approval/store.js'
import { notifySlack } from '../approval/slack.js'
import { audit } from '../audit/logger.js'
import { config } from '../config.js'
import { executeGithub } from '../integrations/github.js'
import type { ToolCall } from '../types.js'

const ToolCallSchema = z.object({
  requestId: z.string().default(() => randomUUID()),
  sessionId: z.string().min(1),
  tool: z.string().min(1),
  args: z.record(z.unknown()).default({}),
  calledAt: z.string().default(() => new Date().toISOString()),
})

async function execute(toolCall: ToolCall): Promise<unknown> {
  if (toolCall.tool.startsWith('github.')) {
    return executeGithub(toolCall.tool.slice('github.'.length), toolCall.args)
  }
  return null
}

export async function handleToolCall(c: Context) {
  const body = await c.req.json().catch(() => null)
  if (!body) return c.json({ error: 'invalid JSON' }, 400)

  const parsed = ToolCallSchema.safeParse(body)
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400)

  const toolCall: ToolCall = parsed.data
  const risk = classify(toolCall.tool)
  const decision = decide(toolCall.tool, risk)

  if (decision.outcome === 'block') {
    audit({ toolCall, risk, outcome: 'block', reason: decision.reason })
    return c.json({ outcome: 'block', reason: decision.reason }, 403)
  }

  if (decision.outcome === 'allow') {
    audit({ toolCall, risk, outcome: 'allow' })
    try {
      const result = await execute(toolCall)
      return c.json({ outcome: 'allow', result })
    } catch (err) {
      return c.json({ outcome: 'allow', error: String(err) }, 502)
    }
  }

  // approve flow: hold request, notify, await human decision
  const { approvalId, promise } = createPending(toolCall)

  try {
    await notifySlack({ approvalId, toolCall })
  } catch (err) {
    cancelPending(approvalId)
    console.error('[gateway] slack notification failed', err)
    return c.json({ outcome: 'error', reason: 'could not send approval request' }, 502)
  }

  const timeout = new Promise<'timed_out'>((res) =>
    setTimeout(() => res('timed_out'), config.approvalTimeoutMs)
  )

  const humanDecision = await Promise.race([promise, timeout])

  if (humanDecision === 'timed_out') {
    cancelPending(approvalId)
    audit({ toolCall, risk, outcome: 'timed_out' })
    return c.json({ outcome: 'timed_out' }, 408)
  }

  if (humanDecision === 'denied') {
    audit({ toolCall, risk, outcome: 'denied' })
    return c.json({ outcome: 'denied' }, 403)
  }

  // approved — execute
  audit({ toolCall, risk, outcome: 'approved' })
  try {
    const result = await execute(toolCall)
    return c.json({ outcome: 'approved', result })
  } catch (err) {
    return c.json({ outcome: 'approved', error: String(err) }, 502)
  }
}

const CallbackSchema = z.object({
  approvalId: z.string(),
  action: z.enum(['approved', 'denied']),
})

export async function handleApprovalCallback(c: Context) {
  const body = await c.req.json().catch(() => null)
  if (!body) return c.json({ error: 'invalid JSON' }, 400)

  const parsed = CallbackSchema.safeParse(body)
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400)

  const { approvalId, action } = parsed.data
  const resolved = resolveApproval(approvalId, action)
  if (!resolved) return c.json({ error: 'approval not found or already resolved' }, 404)

  return c.json({ ok: true })
}
