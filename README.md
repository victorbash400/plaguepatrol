# Plague Patrol

Explore WHO outbreak reports on a globe, discuss source-linked reports in Field Chat, and play patrol missions.

## Local development

Use Node 24 and pnpm 10. Run `pnpm install --frozen-lockfile`, copy `.env.example` to `.env.local`, and configure the AWS resources for the environment. Start Vite with `pnpm dev`. Run `pnpm verify` for the repository checks and production build. The standalone production server uses `pnpm build` and `pnpm start`; set the process environment explicitly and use HTTPS for account testing.

## Vercel deployment

Vercel builds the Vite UI and serves the Node API under the same origin. The server function bundles FFmpeg for dictation. Configure `COGNITO_CLIENT_ID`, `OUTBREAK_CACHE_TABLE`, `BEDROCK_PROJECT_ID`, and `PATROL_MISSION_SECRET` in each target environment. The AWS region defaults to `us-east-1`. See `.env.example` for optional model settings.

Create or reuse the [Vercel AWS OIDC provider](https://vercel.com/docs/oidc/aws). Deploy `infra/vercel-runtime.yml` with the team slug, project name, environment, target cache ARN, and Bedrock project ID. Set the stack's `RuntimeRoleArn` output as `PLAGUE_VERCEL_AWS_ROLE_ARN` in the matching Vercel environment. Keep AWS profile names and access keys out of Vercel. The preview and production credentials are scoped separately. Vercel production uses Nova 2 Sonic for Wisp narration. Set `BEDROCK_VOICE_MODEL_ID` to override the default in preview. The runtime role needs `bedrock:InvokeModelWithBidirectionalStream` for the selected model.

Wisp saves completed conversations in the DynamoDB table configured by `OUTBREAK_CACHE_TABLE`. Chat records have a separate account-scoped key namespace and no expiration field. On first use, Wisp uploads valid browser-local chats for the signed-in account. Registered accounts can reopen chats on another device. The public demo uses a visitor session, so a newly created demo visitor has a separate history.

Follow the [deployment task list](.kiro/specs/production-deployment/tasks.md) for browser acceptance, streaming, performance, promotion, and rollback. Run `/deploy-plague-patrol` in an interactive Kiro session to load the deployment skill.
