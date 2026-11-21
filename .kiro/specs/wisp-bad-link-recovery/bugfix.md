# Bugfix Requirements Document

## Introduction

When a Wisp chat history contains an old answer with a source link that no longer matches the expected WHO report URL, the entire chat history fails to load and disappears. This is caused by strict validation in `readChatHistory` that rejects any message with a mismatched source URL. The fix should allow old answers with bad links to gracefully degrade by dropping the problematic link while preserving the conversation, while maintaining strict validation for new answers.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN an old chat message contains a source link that does not match the expected WHO report URL for that report ID THEN the system throws "Invalid chat history" and the entire conversation disappears

1.2 WHEN `readChatHistory` parses stored chat history and encounters a message with a mismatched source URL THEN the system fails validation for the entire thread including all other messages

### Expected Behavior (Correct)

2.1 WHEN an old chat message contains a source link that does not match the expected WHO report URL for that report ID THEN the system SHALL drop the invalid source link from that message while preserving the message content and the rest of the conversation

2.2 WHEN a new chat reply contains a source link that does not match the expected WHO report URL for that report ID THEN the system SHALL reject the reply with an error (preserving current behavior)

### Unchanged Behavior (Regression Prevention)

3.1 WHEN an old chat message contains valid source links that match their expected WHO report URLs THEN the system SHALL CONTINUE TO preserve those source links in the message

3.2 WHEN a new chat reply contains valid source links THEN the system SHALL CONTINUE TO accept the reply and save it to chat history

3.3 WHEN an old chat message contains valid resources (non-report links) THEN the system SHALL CONTINUE TO preserve those resources in the message

3.4 WHEN chat history contains no source links THEN the system SHALL CONTINUE TO load the chat history normally
