# WHO report source links bugfix

## Introduction

This regression occurred when the browser checked the WHO host but did not verify that the link belonged to the report being displayed.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a report record has a different report's URL or an unrelated page on the WHO website, THEN the original feed reader accepts the record because the URL has the expected origin.

### Expected Behavior (Correct)

2.1 WHEN a report record's URL does not match the approved WHO source for its own report ID, THEN the feed reader SHALL reject the feed and the workspace SHALL offer its existing retry action.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a feed has valid report links or is valid and empty, THEN the feed reader SHALL CONTINUE TO accept it, including legacy report IDs and cached records. For `2026-DON618`, the reader accepts the historical ID URL for compatibility and publishes the verified article URL.
