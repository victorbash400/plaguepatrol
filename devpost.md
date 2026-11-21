## Inspiration

Plague Patrol is a public-health strategy game that connects learning about outbreaks with response simulations and community missions. Players investigate official reports, practise decisions about people and resources, and find practical ways to help through public-health organizations.

[Play Plague Patrol](https://plaguepatrol.nairobilaboratories.com/) · [Watch the demo](https://youtu.be/j250IrdogDo) · [Source code](https://github.com/victorbash400/plaguepatrol) · [Kiro project files](https://github.com/victorbash400/plaguepatrol/tree/main/.kiro)

I wanted to make a game where investigating an outbreak leads somewhere. A player might start by exploring a report, ask who is responding, then choose between a field exercise and an assignment they can complete from home. Kiroween gave that idea its Halloween setting. Illustrated patrol characters, a haunted globe, and Wisp, a ghostly guide, make up the world in which players learn and act.

## What it does

### Investigate an outbreak with Wisp

The globe and flat map let players explore outbreak reports geographically. A searchable table adds disease, publisher, and year filters. Opening a report brings up its publication details, available observations, and original source, so a dated report stays connected to the information it contains.

Wisp is the AI guide inside that workspace. Players can ask what a report says, request its figures, find organizations involved in the response, or ask for a mission. Wisp uses tools to retrieve the relevant material and presents answers alongside source links and interactive mission cards. Saved conversations belong to the signed-in account and can be reopened from the Chats panel.

### Take a role and complete a community mission

A patrol role shapes the assignments Wisp recommends. A Herald can share a sourced awareness message, while a Field Medic can explore volunteer training from the Red Cross and Red Crescent. Briefings explain the assignment, attach official resources, and identify what evidence to submit. Players can listen to the briefing through Amazon Nova 2 Sonic.

For example, a Herald researching an Ebola report in the Democratic Republic of the Congo can ask for something to do from home. The resulting assignment asks for a short message with the report's date, figures, and WHO link. The player can submit a public link or screenshot, receive an explanation of the evidence review, and earn patrol experience when the mission is completed. The organization directory provides another route to official response and training resources.

### Practise response decisions in a strategy game

Field operations give players crews, resources, facilities, and scenario objectives. They command workers, survey districts, open clinics, and carry out prevention or care tasks while managing the approaching threat. The Kisumu malaria exercise includes a Vector Workshop and household net installation. These exercises give players concrete decisions to make about how a response comes together. Their profile tracks experience and achievements, and field-operation progress is saved on the current device.

## How we built it

### Kiro turned the product into implementable work

I used Kiro IDE and CLI with checked-in specs, steering, Powers, and hooks. The [outbreak map spec](https://github.com/victorbash400/plaguepatrol/tree/main/.kiro/specs/outbreak-map) defines ingestion and geographic precision. The [field chat and missions spec](https://github.com/victorbash400/plaguepatrol/tree/main/.kiro/specs/field-chat-and-missions) connects Wisp's tools to mission briefings and evidence review. The [battlefield spec](https://github.com/victorbash400/plaguepatrol/tree/main/.kiro/specs/battlefield-upgrade) describes the strategy gameplay. Requirements, designs, and task lists gave each change a defined behavior and a place to record its checks.

The [steering files](https://github.com/victorbash400/plaguepatrol/tree/main/.kiro/steering) carry recurring rules about source evidence, runtime configuration, and the Halloween interface. Two local Powers package more focused review routines. The [outbreak-provenance Power](https://github.com/victorbash400/plaguepatrol/blob/main/.kiro/powers/outbreak-provenance/skills/review-outbreaks/SKILL.md) directs Kiro to check report citations, location precision, missing values, and verification. The [workspace-theme Power](https://github.com/victorbash400/plaguepatrol/blob/main/.kiro/powers/workspace-theme/skills/review-workspace-theme/SKILL.md) brings in the layout reference, shared styling rules, keyboard focus, and viewport checks.

In the IDE, the provenance review traced a WHO link exception from the bugfix spec through the URL helper and regression check. I also exercised that review through Kiro CLI. The Power supplied the project's review method to those sessions. The [post-task verification hook](https://github.com/victorbash400/plaguepatrol/blob/main/.kiro/hooks/task-verification.json) is configured to run `pnpm verify`, and a second hook prompts a runtime configuration review after relevant changes. The [Kiro workflow image](https://github.com/victorbash400/plaguepatrol/blob/main/docs/media/kiro-workflow.png) and [Power review screenshot](https://github.com/victorbash400/plaguepatrol/blob/main/docs/media/kiro-power-review.webp) show that workflow.

### AWS powers the guide and account services

The application uses React and TypeScript with MapLibre for the map. A Node API reads and caches WHO Disease Outbreak News and runs Wisp through the Strands Agents SDK. Amazon Bedrock supplies GLM for reasoning, Gemma models for screenshot review and dictation, and Amazon Nova 2 Sonic for mission narration. Wisp's tools retrieve reports, observations, organizations, and mission recommendations, while the interface streams the tool activity and response.

Amazon Cognito handles identity. DynamoDB stores cached reports and account-scoped Wisp conversations under separate keys. Mission briefs are signed and tied to the account that requested them. Vercel hosts the frontend and API, with AWS runtime credentials obtained through OIDC. The [README's system diagrams](https://github.com/victorbash400/plaguepatrol#system-overview) and [Wisp implementation](https://github.com/victorbash400/plaguepatrol/blob/main/server/workspaceAgent.ts) document the data flow.

## Challenges we ran into

Keeping the source attached to the right report required more than checking whether a link belonged to the WHO website. A WHO link can still point to a different article. We added report-specific URL validation and handled an article whose published URL differed from the usual report-ID format. The [regression checks](https://github.com/victorbash400/plaguepatrol/blob/main/scripts/check-report-links.ts) cover those cases.

Saved conversations needed a different recovery rule from new replies. One mismatched citation could previously prevent chat history from opening. History restore now removes that citation while preserving the messages and valid sources. A new reply containing the same mismatch is still rejected. Keeping those behaviors separate let us recover useful conversations while retaining validation for incoming answers.

Voice and persistence also had to work in the deployed application. Nova narration required the bidirectional Bedrock stream, the appropriate runtime permission, and audio returned in a form the browser could play. Conversations needed account-scoped database storage so a refresh or server restart would not discard them. Those requirements shaped the [voice service](https://github.com/victorbash400/plaguepatrol/blob/main/server/missionVoice.ts) and [chat storage service](https://github.com/victorbash400/plaguepatrol/blob/main/server/chatStore.ts).

## Accomplishments that we're proud of

The game connects an official report, a conversation, a role, and an actionable assignment in one workflow. A player can investigate the report, hear a briefing, submit evidence, and receive an explained review. Field operations extend that experience into decisions about crews, facilities, and prevention.

The Kiro work is inspectable alongside the product. Specs describe the expected behavior, Powers provide repeatable reviews, and regression checks exercise the source and history rules. AWS supports the assistant, narration, evidence review, identity, and saved conversations behind that experience.

## What we learned

Source handling belongs in the design of the interaction. Report identity, publication date, geographic precision, and the original link all affect what Wisp can say and what a mission should ask a player to do. Preserving those relationships made the report viewer, chat tools, and evidence review fit together.

Using Kiro also made the value of a concrete requirement clear. “Preserve the messages and valid citations when reopening a chat” gives an implementation and a regression check something specific to satisfy. Steering keeps recurring decisions available, while a focused Power gives a review session a procedure it can apply to the current change.

## What's next for PlaguePatrol

Next, I want to test the complete learning flow with players and public-health educators, using their feedback to improve briefings, mission difficulty, and the field exercises. I also want to expand the reviewed report coverage and response scenarios, add more organization-linked assignments, and support additional languages. The aim is to make it easier for a player to understand a report, practise a relevant response, and choose a useful next step.

### Submission gallery

The gallery follows this order: thumbnail, product architecture, Kiro workflow, then five views of the game. Each image links to its JPEG.

**1. Plague Patrol**

[![Plague Patrol Halloween thumbnail showing the patrol squad and Kiro ghost confronting plague creatures](docs/media/devpost/01-plague-patrol-thumbnail.jpg)](docs/media/devpost/01-plague-patrol-thumbnail.jpg)

**2. Product architecture**

[![Plague Patrol product architecture showing the workspace, report sources, and AWS services](docs/media/devpost/02-product-architecture.jpg)](docs/media/devpost/02-product-architecture.jpg)

**3. How Kiro was used**

[![How Plague Patrol uses Kiro specs, steering, Powers, and post-task hooks](docs/media/devpost/03-how-kiro-was-used.jpg)](docs/media/devpost/03-how-kiro-was-used.jpg)

**4. Outbreak globe and Wisp**

[![Outbreak globe with the Wisp conversation panel open](docs/media/devpost/04-outbreak-globe-and-wisp.jpg)](docs/media/devpost/04-outbreak-globe-and-wisp.jpg)

**5. Choose a patrol role**

[![Patrol character selection showing the Herald role and appearance choices](docs/media/devpost/05-patrol-character-selection.jpg)](docs/media/devpost/05-patrol-character-selection.jpg)

**6. Explore outbreak reports**

[![Searchable outbreak reports with disease, publisher, and year filters](docs/media/devpost/06-outbreak-report-explorer.jpg)](docs/media/devpost/06-outbreak-report-explorer.jpg)

**7. Command a field operation**

[![Field strategy operation with crew commands, buildings, resources, and response objectives](docs/media/devpost/07-field-strategy-operation.jpg)](docs/media/devpost/07-field-strategy-operation.jpg)

**8. Find public-health organizations**

[![Public-health organization directory alongside the globe and Wisp](docs/media/devpost/08-public-health-organizations.jpg)](docs/media/devpost/08-public-health-organizations.jpg)
