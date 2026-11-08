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

1. Open the spec in Kiro and review the requirements, design, and task graph.
2. Open Organizations and a WHO report in Chrome.
3. Show the two post-task hooks and the provenance Power. Report which checks actually ran.

## Verified Kiro review

Kiro CLI v2 read criterion 6.4 and traced it through the workspace. It found that the country reset disappeared when a refresh returned no reports for that country because the label was derived from the first matching report. The fix stores the selected country independently of the feed, keeping its name and reset control available. See commit `94f4bf6`.

Kiro CLI v3 also read the spec and confirmed that criterion 9.3 requires a cached label and retrieval date. On the development Mac, the default Node connection path timed out while IPv4 reached the Kiro service. This one-session launch was used for the successful read-only check.

```sh
NODE_OPTIONS='--dns-result-order=ipv4first --no-network-family-autoselection' \
  kiro-cli chat --v3 --model glm-5 --no-interactive --trust-tools=read_file \
  'Read .kiro/specs/outbreak-map/requirements.md. Which criterion covers stale WHO data, and what must the workspace show? Do not edit files or run shell commands.'
```

## Completed Kiro task

Kiro CLI v3 ran the `report-source-links` bugfix spec. Kiro tightened the browser feed validator so each link matches its report ID, added regression checks, ran `pnpm verify`, and marked the task complete. Both post-task hooks fired. The README review found the setup instructions still applied. Codex reviewed the patch, reused the server URL builder in the validator, and checked the change against the running feed before merging it.
