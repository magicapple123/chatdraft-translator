# ADR-009 — English-default application localization

**Status · Proposed implementation. Product locales are frozen.**

## Context and problem

Every extension-controlled surface must use English by default and switch live to explicitly selected Simplified Chinese. Browser UI locale and translation target cannot drive application copy. Popup, settings and multiple injected surfaces can run in separate contexts.

## Options considered

- Chrome/WXT browser messages enable manifest localization and static metadata. Browser-controlled locale resolution does not own the dynamic app preference.
- i18next and react-i18next provide mature fallback, React integration, context and plural handling. Evaluate bundle and loading costs per extension target and content overlay.
- A small typed catalog renderer backed by Intl and a React provider handles the current two catalogs with no additional runtime dependency. The project then owns fallback, pluralization, interpolation and tests.

## Proposed decision

Evaluate the small typed catalog option first in P1-05. Ship it only if key parity, English fallback, indexed interpolation, required plurals, Intl formatting and all surface update tests remain simple. Adopt i18next if measured complexity or accessibility needs favor it and the approved dependency plan permits. Registry references checked at intake were i18next 27.2.12 and react-i18next 18.0.3. They were not installed or bundle-tested.

Keep canonical keys under an i18n owner, one English and one zh-CN application resource, and persisted `uiLocale` in trusted settings. Subscribe started popup, options and content UIs to redacted locale changes without remounting task or draft state. Localize error codes and accessible names with stable keys. Use English for missing keys and a safe English fallback for an unknown error. CI checks locale key parity, unexpected keys, used keys where statically knowable, interpolation keys and untranslated UI copy. Use own English-default interface catalog even when host settings use a different locale. Browser chrome and shortcut-management labels remain governed by browser metadata capabilities.

## Consequences and migration

A thin renderer has a small bundle footprint and more tests owned by the project. Stable semantic keys, typed string parameters and a single locale subscription make later library changes local. Tying business branching or style instructions to UI copy would make that change broad and risky.

## Revisit and verify

P1-05 compares compressed bundle size, key typing, fallback, formatting, reduced re-renders and runtime subscription across MV3 contexts. TC-17 verifies locale defaults, persistence and active-task independence. TC-18 captures both locales and narrow layouts. Revisit if pluralization, rich messages, language count, or translator workflows make the simple catalog unwieldy. [WXT i18n](https://wxt.dev/guide/essentials/i18n.html) · [Chrome i18n](https://developer.chrome.com/docs/extensions/reference/api/i18n)

## Phase 1 evidence - 2026-12-14

A Node smoke verified Intl support in both locales and the English fallback path. The [Phase 2 plan](../../development/PHASE_2_MODULE_PLAN.md) proposes a typed catalog backed by React and Intl without a new runtime library. Test propagation and persistence in the built popup and Options, and review bundles and localized layouts. Content surfaces and task independence remain later verification. [Phase 1 validation](../../development/PHASE_1_VALIDATION.md)

## Accepted for Popup and Options - 2026-12-14

A typed pair of catalogs gives both extension pages an English default, persisted `zh-CN`, English fallback and live locale updates without losing keyboard focus. Unit tests cover parity and unknown/missing resources. The branded and packaged browser checks validate settings persistence and visible page copy. Future content surfaces and active-task behavior remain under TC-17 and TC-18. [Phase 2 verification](../../development/PHASE_2_VERIFICATION.md)

## Universal Mode controls · 2026-12-14

The packaged in-page controls use the same typed catalogs. Both package targets changed their in-progress overlay from English to Simplified Chinese while the same loopback request remained active. The locale update traveled independently of the mode, target and Provider checks. Maintain separate keyboard, narrow-layout and accessibility coverage as more surfaces are added. [Packaged verification](../../development/PHASE_6_UNIVERSAL_RUNTIME_PLAN.md#packaged-universal-mode-verification)
