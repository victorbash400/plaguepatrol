# Requirements Document

## Introduction

Plague Patrol is a public-health workspace for exploring outbreak reports, following reports, finding response organizations, and asking questions about source material.

## Glossary

| Term | Meaning |
| --- | --- |
| Outbreak report | A source-attributed public-health record with publication date and stated geography |
| Threat | A stable disease category used to group related reports |
| Follow | A reader preference saved on this device |
| Response action | A reviewed link to an organization’s official response information or an applicable way to help |
| Snapshot | A set of source reports with a recorded retrieval time |

## Requirements

### Requirement 1: Explore outbreaks

**User Story:** As a reader, I want to explore where outbreaks have been reported so I can inspect a report.

#### Acceptance Criteria

1.1. WHEN a valid snapshot loads, THE SYSTEM SHALL present a navigable world map and an equivalent keyboard-operable outbreak list.

1.2. WHEN a report has source-supported point coordinates, THE SYSTEM SHALL show a selectable marker at that location.

1.3. WHEN a report is known only at country scope, THE SYSTEM SHALL associate it with that country’s area and identify its precision as country-level.

1.4. WHEN reports overlap or share an area, THE SYSTEM SHALL provide a way to select each report individually.

1.5. WHEN the reader selects a report from the list or the map, THE SYSTEM SHALL synchronize both surfaces and open the same detail view.

1.6. WHEN a report has no usable geography, THE SYSTEM SHALL keep it available in the list and omit its map feature.

### Requirement 2: Inspect evidence

**User Story:** As a reader, I want to check what a report documents and open the original source.

#### Acceptance Criteria

2.1. WHEN a report opens, THE SYSTEM SHALL show its threat, reported location, report date, and original source link.

2.2. WHEN a report contains a supported numerical observation, THE SYSTEM SHALL display its value with the source’s unit and reporting period.

2.3. IF an observation is absent, THEN THE SYSTEM SHALL omit that value. A reported zero shall remain visible as zero.

2.4. WHILE showing a bundled snapshot, THE SYSTEM SHALL identify the data as a snapshot and display its date separately from individual report dates.

2.5. WHEN two snapshots contain a revision of the same report, THE SYSTEM SHALL preserve the report’s stable identity and retain the source date for the displayed revision.

### Requirement 3: Navigate the workspace

**User Story:** As a reader, I want to move between outbreak reports and organizations using the same navigation structure as BetterSide.

#### Acceptance Criteria

3.1. WHEN the workspace opens, THE SYSTEM SHALL place Home, search, workspace navigation, interests, and account controls in the left rail.

3.2. WHEN the reader selects Organizations, THE SYSTEM SHALL show the organization directory with official links.

3.3. WHEN the reader switches between map and report table, THE SYSTEM SHALL preserve the selected report.

3.4. WHEN a narrow viewport opens navigation, THE SYSTEM SHALL move keyboard focus into the drawer and restore focus on close.

3.5. WHEN a reader searches, THE SYSTEM SHALL filter the visible directory or reports by the entered query.

3.6. WHEN the reader opens a report, THE SYSTEM SHALL show its source and geographic scope in the detail view.

### Requirement 4: Follow a threat

**User Story:** As a reader, I want to follow a threat so I can find it again.

#### Acceptance Criteria

4.1. WHEN the reader follows or unfollows a threat, THE SYSTEM SHALL update its control and the set of followed threats together.

4.2. WHEN the reader reloads on the same device, THE SYSTEM SHALL restore saved follows and match them to reports by stable threat ID.

4.3. IF saving fails, THEN THE SYSTEM SHALL preserve the last saved selection and show an actionable error.

4.4. WHILE presenting follows, THE SYSTEM SHALL identify them as device-local and exclude them from shared participation totals.

### Requirement 5: Find verified ways to help

**User Story:** As a reader, I want to find relevant organization actions and know where a link will take me.

#### Acceptance Criteria

5.1. WHEN a reviewed action applies to the selected report, THE SYSTEM SHALL show its organization, action type, and official destination.

5.2. WHEN the reader chooses an action, THE SYSTEM SHALL open the organization’s destination directly.

5.3. IF a link is expired, unverified, or outside the report’s scope, THEN THE SYSTEM SHALL omit that action.

5.4. WHEN the reader follows a threat, views a report, or opens an action link, THE SYSTEM SHALL leave source observations unchanged and record no confirmed donation or response outcome.

### Requirement 6: Recover from errors

**User Story:** As a reader, I want to continue exploring when part of the experience fails.

#### Acceptance Criteria

6.1. IF the snapshot cannot be loaded or validated, THEN THE SYSTEM SHALL show a retry action and preserve the distinction between a failed load and a valid empty result.

6.2. IF the basemap or graphics context fails, THEN THE SYSTEM SHALL keep the outbreak list and report detail usable.

6.3. WHEN the reader retries, THE SYSTEM SHALL replace the failed request and ignore any later response from the superseded request.

6.4. IF a valid snapshot has no matching reports, THEN THE SYSTEM SHALL keep navigation and applicable filter reset controls available.

### Requirement 7: Use the same flow on desktop and mobile

**User Story:** As a reader using touch, keyboard, or a small screen, I want to complete the same route through the workspace.

#### Acceptance Criteria

7.1. WHILE the workspace is open, THE SYSTEM SHALL keep the shell fixed and confine overflow to the relevant list or detail surface.

7.2. WHEN the layout switches between desktop and compact presentation, THE SYSTEM SHALL retain selection and follow state.

7.3. WHEN controls receive keyboard focus, THE SYSTEM SHALL make the focus visible and allow the reader to select a report, open Organizations, and access the source and action links.

7.4. WHILE the map is open, THE SYSTEM SHALL use a light workspace with compact controls.

### Requirement 8: Account access

**User Story:** As a reader, I want the same account entry sequence as the reference workspace so I can sign in, verify a new account, and recover access.

#### Acceptance Criteria

8.1. WHEN a signed-out player opens Plague Patrol, THE SYSTEM SHALL show a welcome screen that leads to the email and password form.

8.2. WHEN a reader creates an account or resets a password, THE SYSTEM SHALL submit the code to Cognito before opening a session.

8.3. WHEN authentication succeeds, THE SYSTEM SHALL open the workspace and keep the access token in an HTTP-only cookie.

8.4. WHEN a reader signs out, THE SYSTEM SHALL end the session and return to the welcome screen.

### Requirement 9: Shared outbreak feed

**User Story:** As a reader, I want recent source-attributed reports without waiting for every page view to contact WHO.

#### Acceptance Criteria

9.1. WHEN a report is ingested from WHO, THE SYSTEM SHALL preserve its report ID, publication date, and official link.

9.2. WHILE a shared cache entry is fresh, THE SYSTEM SHALL serve it to new server instances without querying WHO again.

9.3. IF WHO is temporarily unavailable and a retained cache entry exists, THEN THE SYSTEM SHALL identify the entry as cached and show its retrieval date.

### Requirement 10: Outbreak chat

**User Story:** As a signed-in player, I want to ask a question about a selected report while the map remains available.

#### Acceptance Criteria

10.1. WHEN the reader opens Chat from the workspace toolbar, THE SYSTEM SHALL open a separate drawer and retain the current map selection.

10.2. WHEN the reader asks a question, THE SYSTEM SHALL run a Strands agent on the Plague Patrol Bedrock project with tools to open the selected report, search workspace reports, and find organizations. THE SYSTEM SHALL show source links returned by the tools.

10.3. IF the reader is signed out or Bedrock cannot return a reply, THEN THE SYSTEM SHALL show an actionable error.

10.4. WHEN the reader stops a voice recording, THE SYSTEM SHALL place a successful transcription in the editable draft. IF transcription fails, THEN THE SYSTEM SHALL preserve the draft and offer retry for the retained recording.

10.5. WHILE a reply is generating, THE SYSTEM SHALL display public reply text as it arrives and show each workspace tool call at its position in the conversation. WHEN the reply completes, THE SYSTEM SHALL preserve the text and tool call sequence in chat history.

## Future releases

Additional live sources, shared patrols, community participation and longitudinal reporting will have their own specs. The first release covers map and table exploration, source provenance, and organization discovery.
