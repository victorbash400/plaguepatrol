# Implementation Plan

- [ ] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Bad Link Causes History Loss
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - **Scoped PBT Approach**: Scope the property to concrete failing cases:
    - Chat history with source URL that doesn't match expected WHO report URL
    - Chat history with MERS report using old item URL format (not matching normalized slug URL)
    - Chat history with multiple sources where one has mismatched URL
  - Test implementation: Create `readChatHistory` test with mismatched source URL
    - Build stored chat history JSON with message containing source `{ id: "2026-DON618", url: "https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON618" }`
    - Expected URL for this ID is the slug-based URL
    - Verify that unfixed code throws "Invalid chat history" error
  - Document counterexamples found (e.g., "readChatHistory(storedWithBadUrl) throws 'Invalid chat history' instead of loading conversation")
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct - it proves the bug exists)
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: 2.1_

- [ ] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Valid Sources and Strict Write Validation
  - **IMPORTANT**: Follow observation-first methodology
  - Observe behavior on UNFIXED code for non-buggy inputs:
    - Chat history with all valid source URLs loads successfully
    - Chat history with no sources loads successfully
    - Chat history with resources (non-report links) loads successfully
    - New replies with bad source URLs are rejected by `readChatReply`
  - Write property-based tests capturing observed behavior patterns:
    - **Property 2a**: For all chat histories with valid sources, `readChatHistory` loads successfully with all sources preserved
    - **Property 2b**: For all new replies with mismatched source URLs, `readChatReply` throws error
    - **Property 2c**: For all chat histories with only resources, `readChatHistory` loads successfully
    - **Property 2d**: For all new replies with valid sources, `readChatReply` accepts and normalizes URLs
  - Verify tests PASS on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [ ] 3. Fix for bad link recovery on chat history load

  - [ ] 3.1 Add filterValidSources helper function
    - Create `filterValidSources(sources: unknown[]): ChatMessage['sources'] | undefined`
    - Validate each source: must have string id, string title, and pass `matchesReportUrl(source.id, source.url)`
    - Return filtered array of valid sources, or `undefined` if empty after filtering
    - _Bug_Condition: isBugCondition(input) where source.url != expectedUrl for source.id_
    - _Expected_Behavior: Bad sources dropped, valid sources preserved, message content unchanged_
    - _Preservation: Valid sources must still pass through unchanged_
    - _Requirements: 2.1_

  - [ ] 3.2 Add messageWithRecovery validator for historical data
    - Create `messageWithRecovery(value: unknown, role: ChatMessage['role']): value is ChatMessage`
    - Validate message structure (role, content, parts, resources) same as current `message` function
    - For sources: use `filterValidSources` instead of strict `every()` validation
    - Apply filtering and return message with potentially reduced/removed sources
    - _Bug_Condition: Stored message with source where matchesReportUrl(id, url) returns false_
    - _Expected_Behavior: Message recovered with bad sources filtered out_
    - _Preservation: Resources and other message fields unchanged_
    - _Requirements: 2.1_

  - [ ] 3.3 Create threadWithRecovery validator using permissive message validation
    - Create `threadWithRecovery(value: unknown): value is Thread`
    - Same structure validation as current `thread` function
    - Use `messageWithRecovery` instead of `message` for message validation
    - _Bug_Condition: Thread containing message with mismatched source URL_
    - _Expected_Behavior: Thread loads with bad sources filtered from messages_
    - _Preservation: Thread structure and valid messages unchanged_
    - _Requirements: 2.1_

  - [ ] 3.4 Update readChatHistory to use threadWithRecovery
    - Replace `thread(value.thread)` with `threadWithRecovery(value.thread)` in validation
    - Replace `value.history.every(thread)` with `value.history.every(threadWithRecovery)`
    - Keep all other validation logic unchanged (ID uniqueness check, etc.)
    - _Bug_Condition: Stored chat history containing message with mismatched source URL_
    - _Expected_Behavior: Chat history loads with bad sources filtered, conversation preserved_
    - _Preservation: Chat history with all valid sources loads identically_
    - _Requirements: 2.1, 3.1, 3.3, 3.4_

  - [ ] 3.5 Keep readChatReply using strict validation (NO CHANGES)
    - Verify `readChatReply` continues to use strict `message` validator
    - This ensures new replies with bad source URLs are still rejected
    - Add comment explaining the distinction between load and save paths
    - _Bug_Condition: N/A (this is preservation of strict write validation)_
    - _Expected_Behavior: Bad sources in new replies still cause rejection_
    - _Preservation: readChatReply must reject replies with mismatched source URLs_
    - _Requirements: 2.2, 3.2_

  - [ ] 3.6 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Bad Link Recovery
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior
    - When this test passes, it confirms the expected behavior is satisfied
    - Run bug condition exploration test from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.1_

  - [ ] 3.7 Verify preservation tests still pass
    - **Property 2: Preservation** - Valid Sources and Strict Write Validation
    - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
    - Run preservation property tests from step 2
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
    - Confirm all tests still pass after fix (no regressions)
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [ ] 4. Checkpoint - Ensure all tests pass
  - Run `pnpm test` (or appropriate test command) to verify all tests pass
  - Verify bug condition tests pass (bad links recovered)
  - Verify preservation tests pass (valid behavior unchanged)
  - Run `pnpm verify` to ensure no type errors or lint issues
  - Ask the user if questions arise

