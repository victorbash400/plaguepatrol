# Wisp Bad Link Recovery Bugfix Design

## Overview

When a Wisp chat history contains an old answer with a source link that no longer matches the expected WHO report URL, the entire chat history fails to load and disappears. This is caused by strict validation in `readChatHistory` that rejects any message with a mismatched source URL. The fix allows old answers with bad links to gracefully degrade by dropping the problematic source while preserving the conversation, while maintaining strict validation for new answers processed through `readChatReply`.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug - when parsing stored chat history containing a message with a source link whose URL does not match the expected WHO report URL for that report ID
- **Property (P)**: The desired behavior - drop the invalid source link from old messages while preserving the message content and rest of conversation
- **Preservation**: Existing validation of new chat replies (must reject bad links), valid source links in old messages, and normal chat history loading
- **readChatHistory**: Function in `src/lib/chatHistory.ts` that parses stored chat history from localStorage
- **readChatReply**: Function in `src/lib/chatHistory.ts` that validates new chat replies before saving
- **matchesReportUrl**: Function in `src/lib/outbreaks.ts` that checks if a source URL matches the expected WHO report URL
- **Source**: A reference to a WHO report with `id`, `title`, and `url` fields

## Bug Details

### Bug Condition

The bug manifests when `readChatHistory` parses stored chat history and encounters a message with a source link that does not match the expected WHO report URL for that report ID. The `message` validation function uses `matchesReportUrl` to strictly validate every source, causing the entire thread validation to fail when any source URL mismatches.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type { raw: string | null, reportIdToExpectedUrl: Map<string, string> }
  OUTPUT: boolean
  
  LET parsed = JSON.parse(input.raw)
  LET messages = [...parsed.thread.messages, ...parsed.history.flatMap(h => h.messages)]
  
  FOR EACH message IN messages WHERE message.sources EXISTS DO
    FOR EACH source IN message.sources DO
      LET expectedUrl = reportIdToExpectedUrl.get(source.id)
      IF expectedUrl EXISTS AND source.url != expectedUrl THEN
        RETURN true  // Bug condition met - URL mismatch found
      END IF
    END FOR
  END FOR
  
  RETURN false
END FUNCTION
```

### Examples

- **Example 1: WHO URL format change**
  - Stored source: `{ id: "2026-DON618", url: "https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON618" }`
  - Expected URL: `https://www.who.int/emergencies/disease-outbreak-news/item/middle-east-respiratory-syndrome-coronavirus---kingdom-of-saudi-arabia`
  - Current behavior: Entire chat history fails to load with "Invalid chat history" error
  - Expected behavior: Drop the mismatched source, load the conversation

- **Example 2: Report migrated to reviewed reports with new URL**
  - Stored source: `{ id: "some-report-id", url: "https://www.who.int/old-path/some-report-id" }`
  - Expected URL: `https://reviewed-outbreaks.example.com/reports/some-report-id`
  - Current behavior: Chat history disappears
  - Expected behavior: Preserve message without the source, conversation remains accessible

- **Example 3: Multiple sources with one bad link**
  - Stored sources: `[{ id: "valid-id", url: "correct-url" }, { id: "bad-id", url: "wrong-url" }]`
  - Current behavior: All sources rejected, entire thread fails
  - Expected behavior: Keep valid source, drop bad source, load thread

- **Example 4: Edge case - empty sources after filtering**
  - Stored sources: `[{ id: "bad-id", url: "wrong-url" }]` (only one source, and it's bad)
  - Expected behavior: Message loads with `sources: undefined` or empty array

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- New chat replies with bad source links must continue to be rejected by `readChatReply`
- Valid source links in old messages must continue to be preserved and normalized
- Non-source resources (regular links) in old messages must continue to be preserved
- Chat history with no source links must continue to load normally
- URL normalization for valid MERS reports must continue to work

**Scope:**
All inputs that do NOT involve stored chat history with mismatched source URLs should be completely unaffected by this fix. This includes:
- New chat replies processed through `readChatReply` (strict validation preserved)
- Chat history with all valid source links (normal loading preserved)
- Chat history with no source links (normal loading preserved)
- Chat history with only resources (non-report links) (normal loading preserved)

## Hypothesized Root Cause

Based on the bug description and code analysis, the root cause is:

1. **Overly Strict Validation in `message` Function**: The `message` validation function at line 17-24 in `chatHistory.ts` uses `matchesReportUrl` to validate every source URL. This is appropriate for new replies but too strict for loading historical data.

2. **No Distinction Between Load and Save Paths**: Both `readChatHistory` (loading stored data) and `readChatReply` (validating new data) use the same `message` validation function, but they have different requirements:
   - `readChatHistory`: Should gracefully degrade bad data to preserve user conversations
   - `readChatReply`: Should strictly reject bad data to maintain data integrity

3. **All-or-Nothing Validation**: The current implementation rejects an entire thread if any single source URL doesn't match, rather than filtering out just the problematic source.

## Correctness Properties

Property 1: Bug Condition - Bad Link Recovery

_For any_ stored chat history containing a message with a source link that does not match the expected WHO report URL for that report ID, the fixed `readChatHistory` function SHALL drop the invalid source link from that message while preserving the message content and the rest of the conversation.

**Validates: Requirements 2.1**

Property 2: Preservation - New Reply Validation

_For any_ new chat reply containing a source link that does not match the expected WHO report URL for that report ID, the fixed `readChatReply` function SHALL reject the reply with an error, preserving the current strict validation behavior.

**Validates: Requirements 2.2**

Property 3: Preservation - Valid Sources and Resources

_For any_ stored chat history containing valid source links that match their expected WHO report URLs, or containing valid resources (non-report links), the fixed `readChatHistory` function SHALL preserve those sources and resources exactly as before.

**Validates: Requirements 3.1, 3.3, 3.4**

Property 4: Preservation - New Reply with Valid Sources

_For any_ new chat reply containing valid source links, the fixed `readChatReply` function SHALL accept the reply and save it to chat history with normalized URLs.

**Validates: Requirements 3.2**

## Fix Implementation

### Changes Required

**File**: `src/lib/chatHistory.ts`

**Approach**: Introduce separate validation paths for loading historical data vs. validating new replies.

**Specific Changes**:

1. **Create a permissive source validator for historical data**:
   - Add a new function `filterValidSources` that validates sources and filters out invalid ones rather than rejecting the entire message
   - This function will check each source against `matchesReportUrl` and keep only valid ones
   - Returns `undefined` if no valid sources remain after filtering

2. **Create a permissive message validator for `readChatHistory`**:
   - Add a new function `messageWithRecovery` that validates message structure but uses `filterValidSources` for source handling
   - This allows messages with bad source links to be recovered by dropping just those sources

3. **Update `readChatHistory` to use permissive validation**:
   - Replace the strict `message` validator with `messageWithRecovery` in the thread validation
   - This enables graceful degradation when loading stored chat history

4. **Keep `readChatReply` using strict validation**:
   - The `readChatReply` function continues to use the existing strict `message` validator
   - This ensures new replies with bad source links are rejected

5. **Add helper function to validate and filter sources**:
   ```typescript
   function filterValidSources(sources: unknown[]): ChatMessage['sources'] | undefined {
     const valid = sources.filter(source =>
       record(source) &&
       typeof source.id === 'string' &&
       typeof source.title === 'string' &&
       matchesReportUrl(source.id, source.url)
     ) as ChatMessage['sources']
     return valid.length > 0 ? valid : undefined
   }
   ```

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code, then verify the fix works correctly and preserves existing behavior.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm the root cause analysis.

**Test Plan**: Write tests that parse chat history with mismatched source URLs and verify that the current code throws errors.

**Test Cases**:
1. **URL Mismatch Test**: Create chat history with a source whose URL doesn't match expected, verify `readChatHistory` throws "Invalid chat history" (will fail on unfixed code)
2. **MERS Legacy URL Test**: Create chat history with MERS report using old item URL format, verify current behavior fails (will fail on unfixed code)
3. **Multiple Sources Mixed Test**: Create chat history with one valid and one invalid source, verify entire thread fails (will fail on unfixed code)
4. **Edge Case - Only Bad Sources**: Create message with sources array containing only bad sources, verify thread fails (will fail on unfixed code)

**Expected Counterexamples**:
- All tests throw "Invalid chat history" error
- The error occurs in the `message` validation function when `matchesReportUrl` returns false

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds, the fixed function produces the expected behavior.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := readChatHistory_fixed(input.raw)
  ASSERT result.thread.messages does not contain the bad source
  ASSERT result.thread.messages content is preserved
  ASSERT no error is thrown
END FOR
```

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold, the fixed function produces the same result as the original function.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT readChatHistory_original(input.raw) = readChatHistory_fixed(input.raw)
END FOR

// Additionally verify readChatReply strict validation is preserved
FOR ALL reply WHERE reply has mismatched source URL DO
  ASSERT readChatReply_fixed(reply) throws error
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all non-buggy inputs

**Test Cases**:
1. **Valid Sources Preservation**: Verify chat history with all valid sources loads identically after fix
2. **New Reply Rejection Preservation**: Verify `readChatReply` still rejects replies with bad source URLs
3. **Resources Preservation**: Verify messages with only resources (non-report links) load correctly
4. **Empty Sources Preservation**: Verify messages with no sources load correctly

### Unit Tests

- Test `readChatHistory` with mismatched source URL drops bad source
- Test `readChatHistory` with multiple sources keeps valid ones
- Test `readChatHistory` with all valid sources preserves all
- Test `readChatReply` with mismatched source URL still throws error
- Test `readChatReply` with valid source normalizes URL
- Test MERS legacy URL handling in both paths

### Property-Based Tests

- Generate random chat histories with various source configurations and verify:
  - Bad sources are always dropped
  - Valid sources are always preserved
  - Message content is never modified
  - Thread structure is always maintained
- Generate random new replies and verify:
  - Bad sources always cause rejection
  - Valid sources are normalized correctly

### Integration Tests

- Test full chat history load/save cycle with bad links
- Test that recovered chat history can be saved and loaded again
- Test that UI displays recovered messages correctly
- Test that Wisp chat continues to work after recovery
