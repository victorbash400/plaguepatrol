# Production deployment design

Vercel serves `dist/client` as Vite static assets and routes `/api/*` to a Node function. This keeps browser requests and secure Cognito cookies on the same origin. The function reuses the existing streaming Node handler, bundles FFmpeg for dictation, and runs in the region nearest the AWS services. The standalone Node server remains available for local production checks and container hosting.

Use an AWS OIDC role scoped to the exact Vercel team, project, and environment. The role grants the existing application permissions for the designated DynamoDB table and Bedrock project. Set the Cognito client, cache table, model project, and mission signing secret in the correct Vercel environment. Use separate staging resources where available. Keep the signing secret stable across normal promotions.

Test the preview deployment before attaching the public domain. Record the Git revision, deployment URL, cache behavior, and timings. Check incremental chat events through the public edge, audio limits and FFmpeg, two distinct Cognito sign-ups and sessions, globe rendering, and checkpoint restore. Use the previous healthy production deployment for rollback.

Capture cold and warm transfer size, workspace load, and first chat event. Use the browser waterfall to determine whether optional audio or workspace chunks are loaded before they are needed.
