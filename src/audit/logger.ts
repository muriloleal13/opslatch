import type { RiskLevel, ToolCall } from '../types.js'
import type { AuditEntry } from './types.js'

const log: AuditEntry[] = []
const isProd = process.env.NODE_ENV === 'production'

type AuditParams = {
  toolCall: ToolCall
  risk: RiskLevel
  outcome: AuditEntry['outcome']
  reason?: string
}

export function audit({ toolCall, risk, outcome, reason }: AuditParams): void {
  const entry: AuditEntry = {
    requestId: toolCall.requestId,
    sessionId: toolCall.sessionId,
    tool: toolCall.tool,
    args: toolCall.args,
    risk,
    outcome,
    reason,
    calledAt: toolCall.calledAt,
    decidedAt: new Date().toISOString(),
  }
  log.push(entry)

  if (isProd) {
    console.log('[audit]', JSON.stringify(entry))
  } else {
    const parts = [outcome.padEnd(10), entry.tool.padEnd(24), risk.padEnd(12), `req=${entry.requestId.slice(0, 8)}  session=${entry.sessionId}`]
    if (reason) parts.push(`"${reason}"`)
    console.log('[audit]', parts.join('  '))
  }
}

export function getLog(): AuditEntry[] {
  return [...log]
}

export function getSessionLog(sessionId: string): AuditEntry[] {
  return log.filter((e) => e.sessionId === sessionId)
}
