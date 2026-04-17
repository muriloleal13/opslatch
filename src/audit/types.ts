import type { RiskLevel } from '../types.js'

export type AuditEntry = {
  requestId: string
  sessionId: string
  tool: string
  args: Record<string, unknown>
  risk: RiskLevel
  outcome: 'allow' | 'block' | 'approved' | 'denied' | 'timed_out'
  reason?: string
  calledAt: string
  decidedAt: string
}
