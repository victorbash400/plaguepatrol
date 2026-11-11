# Kiro demo rehearsal

The sample replies below are scripted. Use Kiro’s actual replies and task results when recording. The draft spec files were authored with Codex and are available for Kiro to review.

**Me**

> ok read the outbreak-map spec first. i want the workspace laid out like BetterSide. home and search on the left, organizations under workspace, account at the bottom. map and table in the top bar and chat on the right. what would you check first?

**Sample reply**

> I’d open the workspace in Chrome and walk through Home, Organizations, and the report table. Then I’d open a report and verify that the detail and chat both use the selected WHO record.

**Me**

> yeah. check a country report too. if WHO only gives us a country i want it on the country area. dont stick a dot somewhere and call it the outbreak location.

**Sample reply**

> The country overlay uses reviewed geography, and the detail shows the geographic scope. Reports with unknown geography remain available in the table and search.

**Me**

> ok now check task 12. use a real report and show me the WHO link it used. if the live call fails just tell me what failed.

**Sample reply**

> I’d send a short question about the selected report, compare the returned title and date with the source, and verify the WHO link shown in the drawer.

## Recording cues

1. In the Kiro IDE, open **Specs → outbreak-map**. Show criterion 1.3 for country-level geography, then switch to Design and Task list using the spec toolbar. Task 11 records the live DynamoDB and stale-cache checks.
2. Open **Specs → report-source-links → Task list**. Show the completed task and its regression cases. In **Agent Hooks**, show **Verify spec task** and **Check README after spec tasks**. Both ran when Kiro CLI v3 completed this bugfix. Open **Powers → Installed** to show `outbreak-provenance`.
3. In Plague Patrol, open Organizations, then search for Nipah. Open the India report `2026-DON609` and its original WHO link. Ask chat to find the selected report and look up WHO in the organization directory. Show the individual tool calls, streamed reply, and source links.

The IDE recognizes both specs, the post-task hooks, the steering files, and the installed Power. For a live Kiro prompt, use the CLI command below if IDE chat times out.

## Verified Kiro review

Kiro CLI v2 read criterion 6.4 and traced it through the workspace. It found that the country reset disappeared when a refresh returned no reports for that country because the label was derived from the first matching report. The fix stores the selected country independently of the feed, keeping its name and reset control available. See commit `94f4bf6`.

Kiro CLI v3 also read the spec and confirmed that criterion 9.3 requires a cached label and retrieval date. On the development Mac, the default Node connection path timed out while IPv4 reached the Kiro service. This one-session launch was used for the successful read-only check.

```sh
NODE_OPTIONS='--dns-result-order=ipv4first --no-network-family-autoselection' \
  kiro-cli chat --v3 --model glm-5 --no-interactive --trust-tools=read_file \
  'Read .kiro/specs/outbreak-map/requirements.md. Which criterion covers stale WHO data, and what must the workspace show? Do not edit files or run shell commands.'
```

## Completed Kiro task

Kiro CLI v3 ran the `report-source-links` bugfix spec. Kiro tightened the browser feed validator so each link matches its report ID, added regression checks, ran `pnpm verify`, and marked the task complete. Both post-task hooks fired. The README review found the setup instructions still applied. Codex reviewed the patch, reused the server URL builder in the validator, and checked the change against the running feed before merging it in commit `70e87f9`.

## Provenance review

The IDE shows `outbreak-provenance` under Installed. Its **Try power** action opened a chat with an activation prompt. In the CLI, a read-only session with `--trust-tools=kiro_powers,read_file` successfully activated the Power and loaded the `review-outbreaks` skill. Kiro confirmed that curated map locations must preserve the geographic precision supported by the original WHO report.

In a separate file-only review, Kiro traced two rules to the implementation. A source link must match its own WHO report ID, and unreviewed geography remains searchable without a map feature.

## Halloween workspace review prompt

Open **Specs → halloween-workspace** and show the acceptance criteria for illustrated navigation and motion and sound controls. The spec was drafted with Codex to document the redesign and track verification. The separate Halloween UI work implemented the welcome screen and is developing the workspace. The open tasks are verification work.

> ok check task 2 on the halloween spec. does reduced motion actually stop the flame and smoke? and if i mute the music and reload does it remember? show me what you can prove from the files and what we still need to check in chrome.

Kiro CLI v3 responded to a read-only accessibility review using the IPv4 launch above. It identified that the reduced-motion CSS hides the pause button. The source also disables smoke animation and hides the energy effects in that mode, so the hidden control alone does not establish a defect. The browser checks and the music reload check remain open.

For the recorded demo, use the actual CLI output if the IDE chat times out. The existing source-link bugfix is the example of Kiro implementing a change and firing both post-task hooks.
