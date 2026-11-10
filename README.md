# Plague Patrol

Explore WHO outbreak reports on a world map, browse public-health organizations, save reports on this device, and use the workspace assistant to search reports and organizations. MapLibre uses OpenFreeMap Liberty with globe and flat views. The current WHO feed displays reviewed country areas. Point markers require source-supported coordinates. [WHO Disease Outbreak News](https://www.who.int/emergencies/disease-outbreak-news/)

## Run locally

Use Node.js 22.19 or newer and pnpm 10.24 or newer in the pnpm 10 series.

```sh
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev --host 127.0.0.1
```

Open the URL printed by Vite. To exercise the workspace locally without Cognito, set `PLAGUE_LOCAL_DEMO=1` in `.env.local`, select **Fill demo credentials**, then select **Login**. Keep demo mode off outside the loopback development server. The live WHO feed uses a process cache by default. Set `OUTBREAK_CACHE_TABLE` in `.env.local` to share it across server instances. Refreshes are driven by requests. Fresh reports are cached for 30 minutes, and a retained report snapshot is labeled Cached when WHO is unavailable.

## AWS

Run these commands with an AWS CLI profile that can deploy CloudFormation stacks and manage Bedrock Mantle projects. Replace `your-provisioning-profile` with that profile name.

```sh
export AWS_PROFILE=your-provisioning-profile
aws cloudformation deploy --region us-east-1 --stack-name plaguepatrol-dev --template-file infra/cache.yml
aws cloudformation describe-stacks --region us-east-1 --stack-name plaguepatrol-dev \
  --query 'Stacks[0].Outputs[*].[OutputKey,OutputValue]' --output table
project_id=$(AWS_REGION=us-east-1 node scripts/bedrock-project.mjs --create)
```

The [runtime role template](infra/runtime.yml) grants access to this stack’s cache table and Bedrock project. Replace `your-runtime-principal-arn` with the ARN of the IAM user or role that will assume it.

```sh
runtime_principal_arn=your-runtime-principal-arn
cache_table_arn=$(aws cloudformation describe-stacks --region us-east-1 --stack-name plaguepatrol-dev \
  --query 'Stacks[0].Outputs[?OutputKey==`CacheTableArn`].OutputValue | [0]' --output text)
aws cloudformation deploy --region us-east-1 --stack-name plaguepatrol-dev-access \
  --template-file infra/runtime.yml --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides "RuntimePrincipal=$runtime_principal_arn" \
  "CacheTableArn=$cache_table_arn" "BedrockProjectId=$project_id"
aws cloudformation describe-stacks --region us-east-1 --stack-name plaguepatrol-dev-access \
  --query 'Stacks[0].Outputs[?OutputKey==`RuntimeRoleArn`].OutputValue | [0]' --output text
unset AWS_PROFILE
```

Configure an [AWS CLI role profile](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-role.html) with that `RuntimeRoleArn` and a `source_profile` for the runtime principal. Set the following values in `.env.local` before starting Vite.

| Variable | Value |
| --- | --- |
| `AWS_PROFILE` | Name of the scoped runtime profile |
| `AWS_REGION` | `us-east-1` |
| `COGNITO_CLIENT_ID` | `CognitoClientId` stack output |
| `OUTBREAK_CACHE_TABLE` | `CacheTable` stack output |
| `BEDROCK_PROJECT_ID` | Value of `project_id` |
| `PLAGUE_SECURE_COOKIES` | Set to `1` behind HTTPS |

Chat requires a session. The Strands Agents TypeScript SDK runs the workspace assistant on `zai.glm-5` through short-lived Bedrock Mantle tokens. Replies stream text and individual tool calls, with report and organization links from tool results.

## Production build

`pnpm build` creates the browser bundle in `dist/client` and the Node entry point in `dist/server`. Install production dependencies and run `pnpm start` with the AWS variables above set in the process environment. The runtime uses the AWS credential chain. Set `AWS_PROFILE` only when the host uses a named profile.

Serve the Node process behind HTTPS with response buffering disabled for `/api/chat`. It binds to `127.0.0.1:3000` by default. Set `HOST` and `PORT` as required by the host. Production cookies require HTTPS and the local demo is disabled.

`pnpm verify` checks spec references and task order, builds the app, and checks the current diff. `pnpm check:feed` exercises the WHO feed and checks cache reuse.

## Chat dictation

Install FFmpeg on the server and put `ffmpeg` on its PATH. Dictation uses `BEDROCK_AUDIO_MODEL_ID` (default `google.gemma-4-e2b`) in the same Mantle project as chat. The composer records up to one minute and places the transcript in the editable draft.

## Kiro

Open the outbreak-map feature in the Specs panel to review its requirements, design and task graph. The post-task hooks run project verification and check whether README setup instructions need updating. The `/readme` steering command provides an on-demand review. To use the provenance Power, import `.kiro/powers/outbreak-provenance` from a folder in the Powers panel.

The [Kiro demo notes](kiro-demo-chat.md) record the completed source-link bugfix, both hook results, and the steps to show them in the IDE.

Plague Patrol is a separate project informed by BetterSide’s workspace and caching patterns. The data model is specific to outbreak reports. The feed does not establish current outbreak status or precise case locations. Report details show the feed retrieval date, link to applicable response resources, and display reviewed observations with their reporting date and geographic scope. Observations are tied to the reviewed source revision. Pin an individual report or follow a reviewed disease across its WHO reports. Both preferences are saved on the current device. Reports with no reviewed disease classification can still be pinned.
