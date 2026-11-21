<h1 align="center">Plague Patrol</h1>

<p align="center">
  <img height="32" alt="Built with Kiro" src="https://img.shields.io/badge/Built_with-Kiro-6546A8?style=flat-square">
  <img height="32" alt="Amazon Web Services" src="https://img.shields.io/badge/Cloud-AWS-9A5026?style=flat-square">
  <img height="32" alt="License MIT" src="https://img.shields.io/badge/License-MIT-44465C?style=flat-square">
</p>

Plague Patrol is a public-health strategy game built for Kiroween 2026. Players explore World Health Organization outbreak reports on a globe, ask Wisp to explain the reports and find ways to help, and play field operations based on different response pathways. Kiro organized development and review. AWS runs the assistant, voice, identity, and shared data services.

[Open Plague Patrol](https://plaguepatrol.vercel.app/) or browse the [Kiro project files](.kiro/). To try the hosted app, choose **Login**, select **Fill demo credentials**, and submit **Login**.

## System overview

The React workspace links a map selection to its report, Wisp conversation, and available missions. The server reads and caches WHO Disease Outbreak News, then passes the available reports to Wisp as an explicit search context. Amazon Bedrock powers reasoning, image review, audio transcription, and narration. Vercel serves the workspace and its Node API, with AWS credentials issued to the deployed runtime through OIDC.

```mermaid
flowchart LR
    WHO["WHO Disease Outbreak News"] --> API["Plague Patrol API on Vercel"]
    subgraph Workspace["Player workspace"]
        Globe["Outbreak globe and report view"]
        Wisp["Wisp chat and mission deck"]
        Field["Field operations"]
        Globe --> Wisp
        Globe --> Field
    end
    Globe <--> API
    Wisp <--> API
    API <--> Bedrock["Amazon Bedrock"]
    API <--> Database["Amazon DynamoDB • reports and chats"]
    API <--> Identity["Amazon Cognito • identity"]
```

The account layer scopes saved Wisp chats to the signed-in user. The same DynamoDB table holds cached WHO reports and chat records under separate keys. Report cache entries expire. Completed conversations persist until deleted. Public demo visitors have individual session identities.

## Play a patrol

### Explore outbreaks with Wisp

Select a mapped outbreak to see the report's date, available observations, and official sources. Switch between the globe and flat map, or open the report table to search and filter by disease, publisher, and year. The map represents the geographic precision of the underlying report. The organization directory links to public-health groups and their official response resources.

Wisp connects that research to the next step. It can search reports, open a specific article, show reviewed figures, find response organizations, and recommend a mission. From the report view, **Go to battlefield** opens a simulation and **Real-world mission** opens a task tied to an official source. Players can also ask Wisp for a reminder and choose whether to schedule it. The **Chats** panel reopens saved conversations and imports browser-local chats for the signed-in account when available.

[![Plague Patrol's outbreak globe with the Wisp conversation panel open](docs/media/outbreak-globe.webp)](docs/media/outbreak-globe.webp)

### Choose a role and complete a mission

Equip a patrol role to shape the assignments Wisp recommends. The Herald shares information from official reports, while the Field Medic can explore volunteer training from the Red Cross and Red Crescent. The character panel explains each role and lets the player select its appearance.

Open a Wisp briefing for the mission's steps, source links, and evidence requirement. **Read aloud** plays Amazon Nova 2 Sonic narration. When the player submits a public link or screenshot, Wisp compares the visible evidence with the assignment and explains its assessment. Completed missions award patrol experience, and the profile shows progress and achievements.

[![Character selection showing the Herald, role descriptions, and appearance options](docs/media/character-selection.webp)](docs/media/character-selection.webp)

### Run a field operation

Field operations turn response planning into strategy gameplay. Order crews, gather resources, build facilities, survey districts, and carry out the scenario's prevention or care objectives. The cholera exercise shown below starts with crew commands, district surveys, and opening a clinic. The Kisumu malaria exercise includes a Vector Workshop and household net installation. Operations keep their progress on the current device.

[![Cholera field operation showing crew commands, construction, resources, and response objectives](docs/media/field-operation.webp)](docs/media/field-operation.webp)

## Wisp on AWS

Wisp uses a Strands agent with tools for report lookup, reviewed observations, organization search, and mission recommendations. The Node API streams tool activity and replies to the workspace. Report citations are checked against the underlying WHO report IDs, and completed chat turns are saved with their sources and widgets.

Amazon Bedrock supplies GLM for reasoning, Gemma models for dictation and screenshot review, and Nova 2 Sonic for narration. For narration, the API reads the signed mission briefing, sends passages through a bidirectional Nova stream, and returns a WAV for playback.

```mermaid
flowchart LR
    Request["Question and selected report"] --> Agent["Wisp agent"]
    Reports["WHO reports and reviewed observations"] --> Tools["Report and mission tools"]
    Tools <--> Agent
    Agent <--> Reasoning["Amazon Bedrock • reasoning"]
    Agent --> Stream["Streamed reply, widgets and checked sources"]
    Stream --> History["DynamoDB • account chat history"]
    Tools --> Briefing["Mission briefing"]
    Briefing --> Sonic["Amazon Bedrock • Nova 2 Sonic"]
    Sonic --> Audio["Read aloud • WAV audio"]
    Evidence["Screenshot or public link"] --> Review["Evidence review"]
    Review <--> Vision["Amazon Bedrock • image review"]
    Briefing --> Review
```

## How Kiro was used

**Specs** broke the work into requirements, design, and tasks. The [outbreak map](.kiro/specs/outbreak-map/requirements.md) spec covers report ingestion, map behavior, and location precision. The [field chat and missions](.kiro/specs/field-chat-and-missions/requirements.md) and [battlefield upgrade](.kiro/specs/battlefield-upgrade/requirements.md) specs cover Wisp's tools, the mission deck, and field operations. The [chat history bugfix spec](.kiro/specs/wisp-bad-link-recovery/bugfix.md) records the case where one mismatched citation could prevent a saved conversation from reopening.

**Steering** kept [outbreak data](.kiro/steering/outbreak-data.md) tied to source evidence and [workspace UI](.kiro/steering/halloween-ui.md) changes tied to interaction and visual rules. The [outbreak-provenance Power](.kiro/powers/outbreak-provenance/skills/review-outbreaks/SKILL.md) gives Kiro a checklist for location precision, report citations, and the checks to run. The [workspace-theme Power](.kiro/powers/workspace-theme/skills/review-workspace-theme/SKILL.md) reviews the shared UI rules, focus, and narrow layouts.

In Kiro IDE, the provenance review followed a concrete WHO URL exception from the [link bugfix spec](.kiro/specs/report-source-links/bugfix.md) through the report URL helper to [its regression check](scripts/check-report-links.ts). Kiro CLI reproduced that review. The theme review used the installed Power to locate the focus and selection rules and identify which checks required a browser.

**Hooks** connect spec tasks to repository checks. The [verification hook](.kiro/hooks/task-verification.json) runs `pnpm verify` after a spec task. The [runtime configuration hook](.kiro/hooks/runtime-config-review.json) checks runtime settings against the environment example and infrastructure templates. The [deployment skill](.kiro/skills/deploy-plague-patrol/SKILL.md) ties release work to the deployment checklist.

[![How Plague Patrol uses Kiro: specs, steering, and Powers guide IDE tasks and post-task verification](docs/media/kiro-workflow.png)](docs/media/kiro-workflow.png)

Open the [Kiro workflow image](docs/media/kiro-workflow.png) or the [Kiro Power review screenshot](docs/media/kiro-power-review.webp) to inspect the workflow and its use in the IDE. The [product architecture image](docs/media/product-architecture.png) and [project thumbnail](docs/media/plague-patrol-thumbnail.png) are available as standalone submission assets.

## Local development

Use Node.js 24 and pnpm 10. Configure a Bedrock project in the target AWS region and use the templates in [infra](infra/) for the DynamoDB table, Cognito client, and local runtime role. Set the resource outputs and AWS profile in `.env.local` using [`.env.example`](.env.example).

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
# Fill in .env.local with your AWS resource values before starting Vite.
pnpm dev
```

Run `pnpm verify` for the specifications, gameplay, citations, account-scoping tests, and production build. Run `pnpm check:feed` when working on the live WHO adapter. For standalone production, run `pnpm build` and `pnpm start` with the required environment supplied to the Node process.

## Vercel deployment

Set `COGNITO_CLIENT_ID`, `OUTBREAK_CACHE_TABLE`, `BEDROCK_PROJECT_ID`, and `PATROL_MISSION_SECRET` in the target deployment environment. The default AWS region is `us-east-1`. Deploy [the Vercel runtime role](infra/vercel-runtime.yml) against the project's [AWS OIDC provider](https://vercel.com/docs/oidc/aws) and set its output as `PLAGUE_VERCEL_AWS_ROLE_ARN`. The build bundles FFmpeg for dictation. Production uses `amazon.nova-2-sonic-v1:0` for narration and requires `bedrock:InvokeModelWithBidirectionalStream`.

See the [deployment task list](.kiro/specs/production-deployment/tasks.md) for browser acceptance, promotion, and rollback.

## License

The project code is released under the [MIT License](LICENSE). Third-party content retains its respective licenses.
