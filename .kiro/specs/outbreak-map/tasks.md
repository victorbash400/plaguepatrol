# Implementation Plan: Outbreak map

## Overview

Review the requirements and design before running a task. Leave a task open until its listed checks have passed. Requirement references point to numbered acceptance criteria. Tasks 2 and 3 can proceed independently after task 1. Task 4 joins them.

## Tasks

- [x] 1. Establish the browser workspace
  - Set up pnpm, Vite, React and TypeScript with minimal entry points.
  - Define the original shell and responsive layout from the reviewed BetterSide reference. Create independent surfaces for map, list and detail.
  - Verify the shell stays fixed with long list content at desktop and compact widths.
  - Chrome kept the page fixed with the long outbreak table contained in its scroll region at 1590 px and 390 px widths.
  - _Requirements: 7.1, 7.2, 7.4_

- [x] 2. Define and validate the outbreak snapshot
  - Add typed reports, stable disease identifiers, observations and action metadata.
  - Select and attribute a small curated set of public reports. Document the identity and geography decisions for each.
  - Validate unique IDs, dates, point ranges, country codes and relationship integrity. Verify absent and zero values independently.
  - Audited all 14 mapped reports against WHO and verified their country codes resolve to map geometry. Checked that all 40 live report URLs resolve directly and that the corrected MERS link survives saved chats and shared snapshots.
  - _Dependencies: 1_
  - _Requirements: 1.2, 1.3, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 5.3, 6.1_

- [x] 3. Implement the MapLibre workspace
  - Create the map adapter with lifecycle management, camera snapshots and callbacks for selected features.
  - Render point and area layers separately. Keep a stable mapping between map features and report IDs.
  - Verify multiple reports in the same area remain independently reachable. Expose map failures to the workspace.
  - Chrome listed three reports from the Kenya area and opened two of them. The map-feature checks cover overlapping point reports and keep country areas separate from point markers.
  - Forced WebGL context loss in Chrome after zooming and rotating. Retry rebuilt the map and kept the adjusted camera view.
  - _Dependencies: 1_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 6.2_

- [x] 4. Connect outbreak list and source detail
  - Build the keyboard-operable list and details with one shared selection ID.
  - Show publication date, snapshot date, geography precision and original source. Display only observations actually supplied.
  - Verify that map selection, list selection and compact layout changes retain the correct report.
  - Clicking Kenya selected the November 6 report. Keyboard selection opened the October 8 report in the same country list. Switching to the table preserved that report and its WHO link, and an emulated tap selected the November 6 report at compact width.
  - _Dependencies: 2, 3_
  - _Requirements: 1.1, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 6.2, 6.4, 7.2, 7.3_

- [x] 5. Verify workspace navigation and organization discovery
  - Compare the left rail hierarchy, account placement, and globe against BetterSide.
  - Verify directory search, official organization links, map and table switching, and keyboard focus in the mobile drawer.
  - Chrome verified the Organizations drawer and WHO search at compact width. Opening navigation moved focus to its close control, Escape restored focus to the trigger, and the Outbreaks row retained the selected report across views.
  - _Dependencies: 4_
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 7.3_

- [x] 6. Add device-local follows
  - Implement Follow and Unfollow against stable threat IDs and show the followed view.
  - Verify reload persistence and failed saves. Ensure follow changes leave source observations intact.
  - Chrome retained a Nipah disease follow after reload and showed its matching reports. Unfollowing removed them from the Following view. The automated checks cover a failed save and legacy pins.
  - _Dependencies: 4_
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 5.4_

- [x] 7. Surface verified organization actions
  - Review official links for scope, destination and expiry. Show organization and action type in the detail surface.
  - Verify a report with a valid action and a report without an eligible action. Confirm that opening a link leaves health observations and participation unchanged.
  - Verified the official WHO Africa and IFRC response pages. Rendered the Ebola and Nipah details and a saved chat before and after the review cutoff. Expired response links disappear and the report observations and official directory links remain available.
  - _Dependencies: 4_
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 7.3_

- [x] 8. Verify the complete route and recovery behavior
  - Walk through list and map selection, report source, directory navigation, follow persistence and an official action.
  - Test desktop, touch, keyboard and reduced motion. Exercise load failure, explicit retry and obsolete response handling.
  - Run build and type checks. Confirm task status matches actual changes and check results before recording.
  - Chrome kept the table and selected report available during a blocked basemap request. Retrying restored the map controls without clearing selection. Blocking the feed separately showed Retry, and the retry cleared the error after restoring access. Reduced-motion emulation disabled the drawer transition.
  - Chrome canceled the superseded feed request during development-mode remount and rendered reports from the succeeding request. A compact-width emulated touch tap opened the correct country report.
  - A controlled Chrome test delivered the older response after the newer table rendered. The table kept the newer snapshot. The WHO Africa action opened its official destination in a separate tab and left the selected report visible.
  - _Dependencies: 5, 6, 7_
  - _Requirements: 3.3, 3.4, 3.5, 3.6, 6.1, 6.2, 6.3, 6.4, 7.1, 7.2, 7.3, 7.4_

- [x]* 9. Expand organization coverage
  - Add official public-health organizations with documented coverage. Verify destination links.
  - Verified the agencies’ official pages for PAHO (Americas), ECDC (EU/EEA), and U.S. CDC (United States and global). Live chat retrieved the official ECDC link through the directory tool.
  - _Dependencies: 5_
  - _Requirements: 3.1, 3.2_

- [x] 10. Verify isolated Cognito account access
  - Provision the Plague Patrol user pool and app client, then configure the application with its client ID.
  - Verify sign-up, email confirmation, sign-in, session restore, reset, and sign-out against that pool.
  - Verify that a tab opened under a different account cannot send chat or audio or sign out the current session.
  - The live pool allows self-sign-up, verifies email, and uses verified email for recovery. The app client enables password sign-in and token revocation.
  - A second disposable account verified the email gate against live Cognito. Sign-in was refused before verification, worked after verification, and session restoration was refused when the email was marked unverified again. The account was removed after testing.
  - A live self-sign-up delivered its confirmation email and rejected sign-in until the code was entered. The password-reset email also arrived and its code worked. The old password was rejected, the replacement password restored the session, and sign-out revoked it. The disposable account was removed.
  - _Dependencies: 1_
  - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [x] 11. Verify the live WHO feed and shared AWS cache
  - Compare normalized metadata and curated country coverage against the original reports.
  - Verify cache reuse across processes, expiry and labeled stale behavior using the Plague Patrol DynamoDB table.
  - Verified source dates and country scope for `2026-DON609` and `2026-DON625`. Two independent processes served the same 40-report snapshot without reaching WHO. A simulated upstream 503 exercised stale recovery and the seven-day cutoff against the live table. The rendered status retained the original retrieval date.
  - _Dependencies: 2_
  - _Requirements: 9.1, 9.2, 9.3_

- [x] 12. Verify the Bedrock chat drawer with a real account
  - Provision the Plague Patrol Mantle project, scope the runtime identity and test a grounded reply for a selected report.
  - Check session enforcement, failed replies, source links, and map selection while the drawer is open.
  - Ask a question that uses multiple tools and confirm that incremental text, each tool status, and the restored chat history preserve their order.
  - Verify dictation with audio, retry after provider failure, and cancellation without sending the draft.
  - A disposable Cognito account received a sourced Strands reply and lost access after sign-out. In Chrome with the local demo session, a live Nipah reply showed separate organization and report tool calls. Text appeared before generation ended, and reload preserved the completed sequence, source link, and selected report. A blocked chat request preserved the draft and succeeded on Retry after access was restored.
  - Chrome recorded synthetic speech with its MediaRecorder. Blocking the transcription endpoint kept the recording and draft available. Retry sent the recording to live Bedrock and appended the transcript to the editable draft. Canceling both recording and in-flight transcription left the draft unsent.
  - _Dependencies: 4, 10, 11_
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

## Notes

- Task 9 is optional and depends only on directory navigation.
- Mark tasks complete after verifying their listed outcomes.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2", "3", "10"] },
    { "id": 2, "tasks": ["4", "11"] },
    { "id": 3, "tasks": ["5", "6", "7", "12"] },
    { "id": 4, "tasks": ["8", "9"] }
  ]
}
```
