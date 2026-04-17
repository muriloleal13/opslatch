import type { RiskLevel } from '../types.js'
import { policyConfig } from './rules.js'

function matchPattern(toolName: string, pattern: string): boolean {
  if (pattern.endsWith('*')) return toolName.startsWith(pattern.slice(0, -1))
  return toolName === pattern
}

export function classify(toolName: string): RiskLevel {
  for (const { pattern, risk } of policyConfig.toolPatterns) {
    if (matchPattern(toolName, pattern)) return risk
  }
  // unknown tools require approval rather than silent allow/block
  return 'write'
}
