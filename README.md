# Plague Patrol

Explore WHO outbreak reports on a world map, browse public-health organizations, save reports on this device, and use the workspace assistant to search reports and organizations. MapLibre uses OpenFreeMap Liberty with globe and flat views. The current WHO feed displays reviewed country areas. Point markers require source-supported coordinates. [WHO Disease Outbreak News](https://www.who.int/emergencies/disease-outbreak-news/)

## Run locally

```sh
pnpm install
pnpm dev --host 127.0.0.1
```

Open the URL printed by Vite. To exercise the workspace locally without Cognito, set `PLAGUE_LOCAL_DEMO=1` in `.env.local` and use **Sign in with demo**. Keep demo mode off outside the loopback development server. The live WHO feed uses a process cache by default. Set `OUTBREAK_CACHE_TABLE` in `.env.local` to share it across server instances. Refreshes are driven by requests. Fresh reports are cached for 30 minutes, and a retained report snapshot is labeled Cached when WHO is unavailable.

## AWS

Use a project-scoped AWS identity with permissions to read and write the cache and call Bedrock inference on the Plague Patrol project. Provision with a separate identity that can deploy the stack and manage Mantle projects.

```sh
aws cloudformation deploy --region us-east-1 --stack-name plaguepatrol-dev --template-file infra/cache.yml
AWS_REGION=us-east-1 node scripts/bedrock-project.mjs --create
```

The optional [runtime role template](infra/runtime.yml) grants access to this stack’s cache table and Bedrock project. Set `RuntimePrincipal` to the intended local AWS identity. Configure an AWS CLI profile that assumes the resulting role and set `AWS_PROFILE` to that profile.

Copy `.env.example` to `.env.local`. Set `COGNITO_CLIENT_ID` to the stack’s `CognitoClientId` output. Use `PLAGUE_SECURE_COOKIES=1` behind HTTPS. Set `BEDROCK_PROJECT_ID` to the returned project ID and `OUTBREAK_CACHE_TABLE` to `plaguepatrol-dev-outbreak-cache`. The server uses the AWS credential chain to sign short-lived Mantle tokens for `zai.glm-5`. Keep AWS credentials out of the Vite client. Chat requires a session. The Strands Agents TypeScript SDK runs the workspace assistant with tools for opening reports, searching outbreaks, and finding organizations. The app renders report and organization links returned by those tools. The local demo is intended for development on loopback.

`pnpm verify` checks spec references and task order, builds the app, and checks the current diff. `pnpm check:feed` exercises the WHO feed and checks cache reuse.

## Chat dictation

Install FFmpeg on the server and put `ffmpeg` on its PATH. Dictation uses `BEDROCK_AUDIO_MODEL_ID` (default `google.gemma-4-e2b`) in the same Mantle project as chat. The composer records up to one minute and places the transcript in the editable draft.

## Kiro

Open the outbreak-map feature in the Specs panel to review its requirements, design and task graph. The post-task hooks run project verification and check whether README setup instructions need updating. The `/readme` steering command provides an on-demand review. To use the provenance Power, import `.kiro/powers/outbreak-provenance` from a folder in the Powers panel.

Plague Patrol is a separate project informed by BetterSide’s workspace and caching patterns. The data model is specific to outbreak reports. The feed does not establish current outbreak status or precise case locations. Report details show the feed retrieval date, link to applicable response resources, and display reviewed observations with their reporting date and geographic scope. Observations are tied to the reviewed source revision. Pin an individual report or follow a reviewed disease across its WHO reports. Both preferences are saved on the current device. Reports with no reviewed disease classification can still be pinned.
