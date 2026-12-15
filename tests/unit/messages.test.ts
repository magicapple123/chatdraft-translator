import { describe, expect, it } from 'vitest';

import { en } from '../../src/i18n/en';
import { catalogs, renderMessage } from '../../src/i18n/messages';
import { zhCN } from '../../src/i18n/zh-CN';
import { defaultPreferences } from '../../src/settings/preferences';

describe('application messages', () => {
  it('ships complete, nonempty catalogs with the same keys', () => {
    expect(Object.keys(zhCN).sort()).toEqual(Object.keys(en).sort());
    for (const catalog of Object.values(catalogs)) {
      expect(Object.values(catalog).every((text) => text.trim().length > 0)).toBe(true);
    }
  });

  it('uses the independent English default and an explicit Simplified Chinese choice', () => {
    expect(renderMessage(defaultPreferences.uiLocale, 'settingsTitle')).toBe('Settings');
    expect(renderMessage('zh-CN', 'settingsTitle')).toBe('设置');
  });

  it('falls back to English for a missing or empty entry', () => {
    const incomplete = { en, 'zh-CN': { settingsTitle: '   ' } };
    expect(renderMessage('zh-CN', 'settingsTitle', incomplete)).toBe(en.settingsTitle);
    expect(renderMessage('zh-CN', 'openSettings', incomplete)).toBe(en.openSettings);
  });

  it('renders a safe English message for an unknown runtime key', () => {
    const unresolved: unknown = Reflect.apply(renderMessage, undefined, ['zh-CN', 'constructor']);
    expect(unresolved).toBe(en.settingsUnavailable);
  });
});
