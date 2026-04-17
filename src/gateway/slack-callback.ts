import type { Context } from 'hono'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { resolveApproval } from '../approval/store.js'
import { config } from '../config.js'
import type { ApprovalAction } from '../approval/types.js'

function verifySignature(rawBody: string, timestamp: string, signature: string): boolean {
  if (!config.slack.signingSecret) return false

  const fiveMinutesAgo = Math.floor(Date.now() / 1000) - 300
  if (Number(timestamp) < fiveMinutesAgo) return false

  const expected = 'v0=' + createHmac('sha256', config.slack.signingSecret)
    .update(`v0:${timestamp}:${rawBody}`)
    .digest('hex')

  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  } catch {
    return false
  }
}

type SlackPayload = {
  actions: Array<{ action_id: string; value: string }>
}

export async function handleSlackCallback(c: Context) {
  const rawBody = await c.req.text()
  const timestamp = c.req.header('x-slack-request-timestamp') ?? ''
  const signature = c.req.header('x-slack-signature') ?? ''

  if (!verifySignature(rawBody, timestamp, signature)) {
    return c.json({ error: 'invalid signature' }, 400)
  }

  const params = new URLSearchParams(rawBody)
  let payload: SlackPayload
  try {
    payload = JSON.parse(params.get('payload') ?? '')
  } catch {
    return c.json({ error: 'invalid payload' }, 400)
  }

  const action = payload.actions?.[0]
  if (!action) return c.text('', 200)

  const { action_id, value: approvalId } = action
  if (action_id !== 'approved' && action_id !== 'denied') return c.text('', 200)

  resolveApproval(approvalId, action_id as ApprovalAction)

  // Slack requires a fast 200 — do not await downstream work here
  return c.text('', 200)
}
