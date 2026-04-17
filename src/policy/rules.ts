import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import type { PolicyConfig } from './types.js'
import type { PolicyDecision, RiskLevel } from '../types.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
export const policyConfig: PolicyConfig = JSON.parse(
  readFileSync(join(__dirname, '../../policy.json'), 'utf-8')
)

export function decide(toolName: string, risk: RiskLevel): PolicyDecision {
  for (const override of policyConfig.overrides) {
    const toolMatch = !override.tool || override.tool === toolName
    const riskMatch = !override.risk || override.risk === risk
    if (toolMatch && riskMatch) {
      if (override.decision === 'block') {
        return { outcome: 'block', reason: override.reason ?? 'blocked by policy override' }
      }
      return { outcome: override.decision }
    }
  }

  const outcome = policyConfig.defaultRules[risk]
  if (outcome === 'block') return { outcome: 'block', reason: 'blocked by default policy' }
  return { outcome }
}
