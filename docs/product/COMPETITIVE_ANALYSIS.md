# Competitive Analysis

This is a public documentation review for product design. No hands-on comparison, privacy audit, or performance benchmark was performed.

| Product | Documented offering | Relevance to ChatDraft Translator |
| --- | --- | --- |
| DeepL for Chrome | Browser-integrated translation and writing workflows. [DeepL Chrome extension](https://www.deepl.com/en/chrome-extension) | Make draft translation discoverable inside normal writing. Measure our editor integration and transition cost. |
| Immersive Translate | In-input translation using configurable shortcuts. [Input box translation](https://immersivetranslate.com/en/docs/input/) | A direct input shortcut can reduce steps. Verify commands, undo behavior, and focus handling on the five independent sites. |

The project baseline couples bounded conversation context and BYOK to a guarded draft replacement and a task-bound preview. The [user scenarios](USER_SCENARIOS.md) define the interactions to validate with representative chats. Comparative claims about other products' credential handling, context behavior or accuracy would require direct testing.
