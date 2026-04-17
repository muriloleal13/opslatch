import { config } from '../config.js'
import type { ToolCall } from '../types.js'

type SlackNotifyParams = {
  approvalId: string
  toolCall: ToolCall
}

export async function notifySlack({ approvalId, toolCall }: SlackNotifyParams): Promise<void> {
  if (!config.slack.webhookUrl) {
    console.log(`[slack] no SLACK_WEBHOOK_URL — approval needed  tool=${toolCall.tool}  approvalId=${approvalId}`)
    return
  }

  const res = await fetch(config.slack.webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: `Approval needed: \`${toolCall.tool}\``,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Approval needed*\n*Tool:* \`${toolCall.tool}\`\n*Session:* ${toolCall.sessionId}\n*Args:* \`${JSON.stringify(toolCall.args)}\``,
          },
        },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: { type: 'plain_text', text: 'Approve' },
              style: 'primary',
              action_id: 'approved',
              value: approvalId,
            },
            {
              type: 'button',
              text: { type: 'plain_text', text: 'Deny' },
              style: 'danger',
              action_id: 'denied',
              value: approvalId,
            },
          ],
        },
      ],
    }),
  })

  if (!res.ok) throw new Error(`Slack webhook returned ${res.status}`)
}
