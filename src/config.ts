export const config = {
  port: Number(process.env.PORT ?? 3000),
  approvalTimeoutMs: Number(process.env.APPROVAL_TIMEOUT_MS ?? 60_000),
  slack: {
    webhookUrl: process.env.SLACK_WEBHOOK_URL ?? '',
    signingSecret: process.env.SLACK_SIGNING_SECRET ?? '',
  },
  github: {
    token: process.env.GITHUB_TOKEN ?? '',
    owner: process.env.GITHUB_OWNER ?? '',
    repo: process.env.GITHUB_REPO ?? '',
  },
}
