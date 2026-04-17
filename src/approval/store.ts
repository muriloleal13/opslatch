import { randomUUID } from 'crypto'
import type { ToolCall } from '../types.js'
import type { ApprovalAction } from './types.js'

type PendingApproval = {
  toolCall: ToolCall
  resolve: (action: ApprovalAction) => void
}

const pending = new Map<string, PendingApproval>()

export function createPending(toolCall: ToolCall): {
  approvalId: string
  promise: Promise<ApprovalAction>
} {
  const approvalId = randomUUID()
  let resolve!: (action: ApprovalAction) => void
  const promise = new Promise<ApprovalAction>((res) => { resolve = res })
  pending.set(approvalId, { toolCall, resolve })
  return { approvalId, promise }
}

export function resolveApproval(approvalId: string, action: ApprovalAction): boolean {
  const entry = pending.get(approvalId)
  if (!entry) return false
  entry.resolve(action)
  pending.delete(approvalId)
  return true
}

export function cancelPending(approvalId: string): void {
  pending.delete(approvalId)
}

export function getPendingIds(): string[] {
  return [...pending.keys()]
}
