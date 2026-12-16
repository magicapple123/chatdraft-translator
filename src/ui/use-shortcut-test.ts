import { useCallback, useEffect, useRef, useState } from 'react';
import { browser } from 'wxt/browser';

import {
  shortcutTestMessageSchema,
  shortcutTestPortName,
  shortcutTestProtocolVersion,
  type ShortcutTestCommand,
} from '../shortcut-test-protocol';

export type ShortcutTestStatus = 'idle' | 'waiting' | 'success' | 'timeout';

export interface ShortcutTestState {
  readonly active: ShortcutTestCommand | null;
  readonly status: ShortcutTestStatus;
  readonly command: ShortcutTestCommand | null;
}

interface ActiveTest {
  readonly command: ShortcutTestCommand;
  readonly port: ReturnType<typeof browser.runtime.connect>;
  readonly timeout: ReturnType<typeof setTimeout>;
}

export function useShortcutTest() {
  const [state, setState] = useState<ShortcutTestState>({
    active: null,
    status: 'idle',
    command: null,
  });
  const activeRef = useRef<ActiveTest | null>(null);

  const cleanup = useCallback((next: ShortcutTestState) => {
    const current = activeRef.current;
    activeRef.current = null;
    if (current) {
      clearTimeout(current.timeout);
      try {
        current.port.disconnect();
      } catch {
        // The background port may already be closed.
      }
    }
    setState(next);
  }, []);

  const cancel = useCallback(() => {
    cleanup({ active: null, status: 'idle', command: null });
  }, [cleanup]);

  useEffect(() => {
    if (state.status !== 'waiting') return undefined;
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') cancel();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.status, cancel]);

  useEffect(
    () => () => {
      const current = activeRef.current;
      activeRef.current = null;
      if (current) {
        clearTimeout(current.timeout);
        try {
          current.port.disconnect();
        } catch {
          // The background port may already be closed.
        }
      }
    },
    [],
  );

  const start = useCallback(
    (command: ShortcutTestCommand) => {
      if (activeRef.current) return;
      let port: ReturnType<typeof browser.runtime.connect>;
      try {
        port = browser.runtime.connect({ name: shortcutTestPortName });
      } catch {
        setState({ active: null, status: 'timeout', command });
        return;
      }
      const timeout = setTimeout(() => {
        if (activeRef.current?.port !== port) return;
        cleanup({ active: null, status: 'timeout', command });
      }, 3_000);
      activeRef.current = { command, port, timeout };
      setState({ active: command, status: 'waiting', command });
      port.onMessage.addListener((payload: unknown) => {
        if (activeRef.current?.port !== port) return;
        const parsed = shortcutTestMessageSchema.safeParse(payload);
        if (
          !parsed.success ||
          parsed.data.kind !== 'shortcut-test.command' ||
          parsed.data.command !== command
        ) {
          return;
        }
        cleanup({ active: null, status: 'success', command });
      });
      port.onDisconnect.addListener(() => {
        if (activeRef.current?.port !== port) return;
        cleanup({ active: null, status: 'timeout', command });
      });
      try {
        port.postMessage({
          version: shortcutTestProtocolVersion,
          kind: 'shortcut-test.watch',
          command,
        });
      } catch {
        cleanup({ active: null, status: 'timeout', command });
      }
    },
    [cleanup],
  );

  return { state, start, cancel };
}
