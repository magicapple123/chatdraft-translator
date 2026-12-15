# User Scenarios

These are acceptance scenarios for the [PRD](PRD.md). The [test specification](../quality/TESTING.md) assigns methods and expected results.

| Scenario | Starting conditions and action | Expected behavior |
| --- | --- | --- |
| New user on a Chinese browser | Open the extension with a fresh profile and configure a target language and Provider. | The initial UI is English. The target remains unset until chosen. The user sees data handling and permissions before translation. |
| Casual multilingual Discord reply | Type a multiline reply with emoji and translate it using Natural. A quoted message is available. | Capture the active conversation only, prioritize the quote, and replace after verified full success. An Undo appears. The user chooses whether to send. |
| Preview a sensitive wording change | Choose Preview Before Replace, translate a professional reply, inspect the read-only context, and then Cancel or Confirm. | Each preview belongs to the right conversation and active task. Cancel preserves the draft. Confirm revalidates it and establishes Undo only on a successful write. |
| Continue typing during a slow request | Trigger a translation and then edit or use an IME before the response arrives. | Preserve the newly typed content. Suppress stale replacement and provide a clear way to retry with a fresh snapshot. |
| Two conversation editors | Start requests in independent composer instances and rerun one. | The rerun supersedes only its own earlier request. Each result is routed to the correct document, editor and task. |
| Network interruption with visible progress | Start a streaming request and disconnect before valid completion. | The draft remains unchanged, partial output never becomes editable draft text, and Retry creates a new task. |
| Undo before and after further editing | Undo a successful replacement immediately, then repeat after modifying the translation or switching rooms. | Restore the exact original draft only while its original editor and replacement revision match. |
| Change interface language while translating | Switching to Simplified Chinese updates still-open surfaces while a Provider responds. | Settings and feedback localize immediately. The task's target, mode, style, Provider and draft remain in effect. |
| Denied or revoked access | Deny a grant or remove one during a task. | Guidance explains how to restore access. An invalidated task cannot commit or trigger new access without the user's action. |
