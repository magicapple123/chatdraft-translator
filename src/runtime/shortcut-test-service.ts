import {
  shortcutTestMessageSchema,
  shortcutTestPortName,
  shortcutTestProtocolVersion,
  type ShortcutTestCommand,
} from '../shortcut-test-protocol';
import { matchesExtensionPageUrl } from './page-url';

interface ShortcutTestPort {
  readonly name: string;
  readonly sender?: {
    readonly id?: string;
    readonly url?: string;
    readonly origin?: string;
    readonly frameId?: number;
    readonly documentLifecycle?: string;
  };
  readonly onMessage: { addListener(listener: (payload: unknown) => void): void };
  readonly onDisconnect: { addListener(listener: () => void): void };
  postMessage(payload: unknown): void;
  disconnect(): void;
}

interface ShortcutTestPages {
  readonly extensionId: string;
  readonly origin: string;
  readonly optionsUrl: string;
}

export function installShortcutTestService(pages: ShortcutTestPages) {
  const watching = new Map<ShortcutTestPort, ShortcutTestCommand>();

  return {
    connect(port: ShortcutTestPort): void {
      if (port.name !== shortcutTestPortName) return;
      const sender = port.sender;
      if (
        !sender ||
        sender.id !== pages.extensionId ||
        !matchesExtensionPageUrl(sender.url, pages.optionsUrl) ||
        (sender.origin !== undefined && sender.origin !== pages.origin) ||
        (sender.frameId !== undefined && sender.frameId !== 0) ||
        (sender.documentLifecycle !== undefined && sender.documentLifecycle !== 'active')
      ) {
        port.disconnect();
        return;
      }
      port.onMessage.addListener((payload) => {
        const parsed = shortcutTestMessageSchema.safeParse(payload);
        if (!parsed.success || parsed.data.kind !== 'shortcut-test.watch') {
          watching.delete(port);
          port.disconnect();
          return;
        }
        watching.set(port, parsed.data.command);
      });
      port.onDisconnect.addListener(() => {
        watching.delete(port);
      });
    },
    dispatch(command: string): void {
      for (const [port, expected] of watching) {
        if (expected !== command) continue;
        watching.delete(port);
        try {
          port.postMessage({
            version: shortcutTestProtocolVersion,
            kind: 'shortcut-test.command',
            command: expected,
          });
        } catch {
          port.disconnect();
        }
      }
    },
    disconnectAll(): void {
      watching.clear();
    },
  };
}
