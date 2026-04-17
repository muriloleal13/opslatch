import type { RiskLevel } from '../types.js'

export type PolicyRule = {
  tool?: string
  risk?: RiskLevel
  decision: 'allow' | 'approve' | 'block'
  reason?: string
}

export type PolicyConfig = {
  toolPatterns: Array<{ pattern: string; risk: RiskLevel }>
  defaultRules: Record<RiskLevel, 'allow' | 'approve' | 'block'>
  overrides: PolicyRule[]
}
