import { Hono } from 'hono'
import { randomUUID } from 'crypto'
import { handleToolCall, handleApprovalCallback } from './handler.js'
import { handleSlackCallback } from './slack-callback.js'
import { handleSession } from './sessions.js'

export const app = new Hono()

app.use('*', async (c, next) => {
  const id = c.req.header('x-request-id') ?? randomUUID()
  await next()
  c.header('X-Request-Id', id)
})

app.get('/health', (c) => c.json({ ok: true }))
app.get('/sessions/:id', handleSession)
app.post('/tool-call', handleToolCall)
app.post('/approval/callback', handleApprovalCallback)
app.post('/slack/callback', handleSlackCallback)
