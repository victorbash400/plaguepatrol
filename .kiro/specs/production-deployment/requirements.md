# Production deployment requirements

## 1. Release acceptance criteria

1.1. When a release is built, one versioned deployment shall serve the Vite frontend and Node API on the same HTTPS origin, with FFmpeg available for dictation.
1.2. When a hosted function starts, it shall obtain scoped AWS permissions through OIDC and load environment configuration and secrets for the selected environment. Credentials and mission signing material shall stay out of the browser bundle, image layers, and logs.
1.3. When staging is deployed, verification shall cover the public workspace, WHO feed and source links, Cognito sign-in and sign-out, account isolation, streamed Field Chat tool events, dictation, and mission checkpoint restore.
1.4. When staging is measured, the release record shall include compressed initial transfer, workspace load, first chat event, and request error rates under a documented test profile.
1.5. When production is promoted, a health check, logs, alarms, rollback target, and public HTTPS smoke test shall be available. The release record shall identify the running revision and the rollback result tested in staging.
