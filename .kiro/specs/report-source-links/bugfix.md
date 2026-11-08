# WHO report source links

## Current behavior

1.1. WHEN a report carries another report's URL or an unrelated page on the WHO site, THEN the feed reader accepts it because it checks the origin alone.

## Expected behavior

2.1. WHEN the official source URL differs from the Disease Outbreak News URL for the record's own report ID, THEN the feed reader SHALL reject the feed and the workspace SHALL keep its existing retry behavior.

## Unchanged behavior

3.1. WHEN the WHO feed contains canonical source links, THEN the reader SHALL CONTINUE TO accept the feed, including legacy report IDs, valid empty feeds, and cached records.
