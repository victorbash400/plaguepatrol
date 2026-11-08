# Kiro demo rehearsal

Scripted practice dialogue. The sample responses are written for rehearsal. Paste the player turns into a real Kiro session and use the actual responses and task results in the recording. The draft spec files were authored with Codex and are ready for Kiro to review.

**Me**

> ok so im building Plague Patrol. real outbreak reports show up as monsters on a world map. you click one, see where the report came from, then zoom into this little pixel battle. i want people to follow a threat and see if theres an actual org they can help too. read the outbreak-map spec and go through the requirements with me first. stay in planning for now.

**Sample reply**

> The spec covers the main route from map to report to battle, plus follows and organization links. One case to pin down is a report that only names a country. Should the player see a country area and a list entry, or only the list entry?

**Me**

> country area is fine. just dont stick a monster in the capital like thats where it actually happened. if theres no useful location keep it in the list. also theres a big difference between nobody reporting a number and the report saying zero. check the criteria cover both.

**Sample reply**

> Requirements 1.2–1.6 cover point, country and unknown geography. Requirements 2.2–2.3 preserve the reporting period and distinguish a missing value from zero. I’d check those cases together when reviewing the first data snapshot.

**Me**

> yeah that works. now look at design. i want the shell like betterside, clean and white with the map doing most of the work. the halloween stuff is in the monsters and the battles. if i back out of the battle i should land right where i was, same zoom and everything. how are you keeping that state?

**Sample reply**

> The workspace holds the selected report. The map adapter captures the camera before entry, and the list and detail surfaces retain their scroll and focus targets. On exit the encounter renderer is disposed, then the workspace restores the previous map context. Reduced motion uses the same route without the camera animation.

**Me**

> ok good. for the demo do a small snapshot. i want real source links we can open. the follow button can just save here on this device for now. the help links go to the org and opening one shouldnt count as a donation or change the case numbers. make sure tasks actually cover all of that.

**Sample reply**

> Task 2 handles the source-backed snapshot. Tasks 6 and 7 cover local follows and official links. Task 8 checks the full journey, including that clicks and follows leave source observations unchanged.

**Me**

> show me where youd start and whats safe to do in parallel. keep the tasks unchecked till we actually do them.

**Sample reply**

> Start with the browser workspace. The snapshot and MapLibre work can proceed independently after that. The list and source detail task joins both. All tasks are pending.

## Recording cues

1. Open the existing outbreak-map spec in Kiro. Walk through requirements, design and tasks as the real session reviews them.
2. Show the distinction between a source-reported point, a country-level report and a report with unknown geography.
3. When implementation has been authorized, ask Kiro to execute a selected task. Show its actual diff and verification before marking it complete.
