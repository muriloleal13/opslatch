export type RiskLevel = 'read' | 'write' | 'destructive'

export type ToolCall = {
  requestId: string
  sessionId: string
  tool: string
  args: Record<string, unknown>
  calledAt: string
}

export type PolicyDecision =
  | { outcome: 'allow' }
  | { outcome: 'approve' }
  | { outcome: 'block'; reason: string }
