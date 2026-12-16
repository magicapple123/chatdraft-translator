import { expect, it } from 'vitest';

import { installShortcutTestService } from '../../src/runtime/shortcut-test-service';
import { detectShortcutBrowser } from '../../src/ui/shortcut-browser';
import {
  shortcutTestPortName,
  shortcutTestProtocolVersion,
} from '../../src/shortcut-test-protocol';

it('detects Edge, Chrome and unknown browsers from UA-CH brands and user agents', () => {
  expect(
    detectShortcutBrowser({
      userAgentData: { brands: [{ brand: 'Microsoft Edge' }, { brand: 'Google Chrome' }] },
      userAgent: 'Mozilla/5.0 Chrome/130.0',
    }),
  ).toBe('edge');
  expect(
    detectShortcutBrowser({
      userAgentData: { brands: [{ brand: 'Google Chrome' }] },
      userAgent: 'Mozilla/5.0 Edg/130.0',
    }),
  ).toBe('chrome');
  expect(
    detectShortcutBrowser({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/130.0 Edg/130.0',
    }),
  ).toBe('edge');
  expect(detectShortcutBrowser({ userAgent: 'Mozilla/5.0 Chrome/130.0 Safari/537.36' })).toBe(
    'chrome',
  );
  expect(detectShortcutBrowser({ userAgent: 'Mozilla/5.0 Firefox/130.0' })).toBe('unknown');
  expect(detectShortcutBrowser({ userAgent: '', userAgentData: { brands: [] } })).toBe('unknown');
  expect(detectShortcutBrowser({})).toBe('unknown');
});

function fakePort(name: string, sender?: Record<string, unknown>) {
  let onMessage: ((payload: unknown) => void) | undefined;
  let onDisconnect: (() => void) | undefined;
  const posted: unknown[] = [];
  const port = {
    name,
    sender: sender as never,
    onMessage: { addListener: (listener: (payload: unknown) => void) => (onMessage = listener) },
    onDisconnect: { addListener: (listener: () => void) => (onDisconnect = listener) },
    postMessage: (payload: unknown) => posted.push(payload),
    disconnect: () => {
      onDisconnect?.();
    },
    posted,
    emit: (payload: unknown) => onMessage?.(payload),
    drop: () => onDisconnect?.(),
  };
  return port;
}

const pages = {
  extensionId: 'extension-id',
  origin: 'chrome-extension://extension-id',
  optionsUrl: 'chrome-extension://extension-id/options.html',
};

const watch = (command: 'translate-draft' | 'undo-translation') => ({
  version: shortcutTestProtocolVersion,
  kind: 'shortcut-test.watch',
  command,
});

it('accepts only the Options page and dispatches each watched command once', () => {
  const service = installShortcutTestService(pages);
  const sender = {
    id: 'extension-id',
    url: 'chrome-extension://extension-id/options.html#custom-style',
    origin: 'chrome-extension://extension-id',
    frameId: 0,
    documentLifecycle: 'active',
  };
  for (const bad of [
    fakePort('other-port', sender),
    fakePort(shortcutTestPortName, { ...sender, id: 'other' }),
    fakePort(shortcutTestPortName, {
      ...sender,
      url: 'chrome-extension://extension-id/popup.html',
    }),
    fakePort(shortcutTestPortName, { ...sender, origin: 'https://example.test' }),
    fakePort(shortcutTestPortName, { ...sender, frameId: 1 }),
    fakePort(shortcutTestPortName, { ...sender, documentLifecycle: 'discarded' }),
  ]) {
    service.connect(bad);
  }
  const port = fakePort(shortcutTestPortName, sender);
  service.connect(port);
  port.emit(watch('translate-draft'));
  const other = fakePort(shortcutTestPortName, sender);
  service.connect(other);
  other.emit(watch('undo-translation'));

  service.dispatch('translate-draft');
  expect(port.posted).toEqual([
    { version: 1, kind: 'shortcut-test.command', command: 'translate-draft' },
  ]);
  service.dispatch('translate-draft');
  expect(port.posted).toHaveLength(1);
  expect(other.posted).toHaveLength(0);

  service.dispatch('undo-translation');
  expect(other.posted).toEqual([
    { version: 1, kind: 'shortcut-test.command', command: 'undo-translation' },
  ]);
});

it('drops invalid messages, disconnects cleanly and clears watchers', () => {
  const service = installShortcutTestService(pages);
  const sender = { id: 'extension-id', url: pages.optionsUrl, origin: pages.origin };
  const invalid = fakePort(shortcutTestPortName, sender);
  service.connect(invalid);
  invalid.emit({ version: 1, kind: 'shortcut-test.command', command: 'translate-draft' });
  expect(invalid.posted).toHaveLength(0);

  const removed = fakePort(shortcutTestPortName, sender);
  service.connect(removed);
  removed.emit(watch('translate-draft'));
  removed.drop();
  service.dispatch('translate-draft');
  expect(removed.posted).toHaveLength(0);

  const cleared = fakePort(shortcutTestPortName, sender);
  service.connect(cleared);
  cleared.emit(watch('translate-draft'));
  service.disconnectAll();
  service.dispatch('translate-draft');
  expect(cleared.posted).toHaveLength(0);
});
