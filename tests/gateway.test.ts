import { test } from 'node:test'
import assert from 'node:assert/strict'
import { app } from '../src/gateway/app.js'
import { getPendingIds } from '../src/approval/store.js'

function post(path: string, body: unknown) {
  return app.request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

test('allow — read tool resolves immediately', async () => {
  const res = await post('/tool-call', { sessionId: 's1', tool: 'get_user', args: {} })
  const body = await res.json() as { outcome: string }
  assert.equal(res.status, 200)
  assert.equal(body.outcome, 'allow')
  assert.ok(res.headers.get('x-request-id'), 'x-request-id header present')
})

test('block — destructive tool is rejected', async () => {
  const res = await post('/tool-call', { sessionId: 's1', tool: 'delete_db', args: {} })
  const body = await res.json() as { outcome: string; reason: string }
  assert.equal(res.status, 403)
  assert.equal(body.outcome, 'block')
  assert.ok(body.reason)
})

test('approve — write tool waits for human then resolves', async () => {
  const pending = post('/tool-call', { sessionId: 's1', tool: 'create_record', args: {} })

  // wait one tick for createPending to register before reading store
  await new Promise((resolve) => setTimeout(resolve, 10))

  const ids = getPendingIds()
  assert.equal(ids.length, 1, 'one approval pending')

  const callback = await post('/approval/callback', { approvalId: ids[0], action: 'approved' })
  assert.equal(callback.status, 200)

  const res = await pending
  const body = await res.json() as { outcome: string }
  assert.equal(res.status, 200)
  assert.equal(body.outcome, 'approved')
})

test('health endpoint returns ok', async () => {
  const res = await app.request('/health')
  const body = await res.json() as { ok: boolean }
  assert.equal(res.status, 200)
  assert.equal(body.ok, true)
})
