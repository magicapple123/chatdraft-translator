import type { CustomStyleChange } from '../settings/custom-styles';
import type { UiLocale } from '../settings/preferences';
import type { ProviderMutation } from '../settings/provider-record';
import type { ProviderDisclosure } from '../settings/settings-record';
import type { PreferencesPatch } from '../settings/translation-preferences';
import {
  settingsProtocolVersion,
  settingsResponseSchema,
  type SettingsPort,
  type SettingsRequest,
  type SettingsView,
  type ProviderTestOutcome,
} from './settings-protocol';

type Listener = (view: SettingsView) => void;
type SettingsMutationRequest = Exclude<
  SettingsRequest,
  {
    kind:
      | 'settings.provider-test.start'
      | 'settings.provider-test.cancel'
      | 'settings.model-list.start'
      | 'settings.model-list.cancel';
  }
>;
type RequestBody = SettingsMutationRequest extends infer Request
  ? Request extends SettingsRequest
    ? Omit<Request, 'version' | 'requestId'>
    : never
  : never;
type Pending = {
  kind: SettingsRequest['kind'];
  observedRevision: number;
  resolve: Listener;
  timeout: ReturnType<typeof setTimeout>;
};
type PendingProviderTest = {
  port: SettingsPort;
  requestId: string;
  resolve(outcome: ProviderTestOutcome): void;
  timeout: ReturnType<typeof setTimeout>;
};
export interface ProviderTestHandle {
  readonly testId: string;
  readonly result: Promise<ProviderTestOutcome>;
  cancel(): void;
}
const unavailable: SettingsView = { state: 'error', code: 'SETTINGS_UNAVAILABLE' };
const unconfirmed: SettingsView = { state: 'error', code: 'SETTINGS_WRITE_UNCONFIRMED' };

export class SettingsClient {
  private port: SettingsPort | undefined;
  private latest: SettingsView | undefined;
  private revision = -1;
  private readonly listeners = new Set<Listener>();
  private readonly pending = new Map<string, Pending>();
  private readonly providerTests = new Map<string, PendingProviderTest>();
  private reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  private reconnectDelayMs = 250;
  constructor(private readonly connect: () => SettingsPort) {}

  getSettings(): Promise<SettingsView> {
    return this.request({ kind: 'settings.get' });
  }
  updateLocale(uiLocale: UiLocale, expectedRevision: number): Promise<SettingsView> {
    return this.updatePreferences({ uiLocale }, expectedRevision);
  }
  updatePreferences(patch: PreferencesPatch, expectedRevision: number): Promise<SettingsView> {
    return this.request({ kind: 'settings.update', expectedRevision, patch });
  }
  updateProvider(change: ProviderMutation, expectedRevision: number): Promise<SettingsView> {
    return this.request({ kind: 'settings.provider', expectedRevision, change });
  }
  updateCustomStyle(change: CustomStyleChange, expectedRevision: number): Promise<SettingsView> {
    return this.request({ kind: 'settings.custom-style', expectedRevision, change });
  }
  acknowledgeProvider(
    disclosure: ProviderDisclosure,
    expectedRevision: number,
  ): Promise<SettingsView> {
    return this.request({ kind: 'settings.provider.acknowledge', disclosure, expectedRevision });
  }
  startProviderTest(providerId: string, providerRevision: number): ProviderTestHandle {
    const testId = crypto.randomUUID();
    let port: SettingsPort;
    try {
      port = this.port ?? this.openPort();
    } catch {
      return {
        testId,
        result: Promise.resolve({ state: 'failed', reason: 'service' }),
        cancel() {},
      };
    }

    const requestId = crypto.randomUUID();
    let resolveResult: (outcome: ProviderTestOutcome) => void = () => undefined;
    const result = new Promise<ProviderTestOutcome>((resolve) => {
      resolveResult = resolve;
    });
    const timeout = setTimeout(() => {
      this.sendProviderTestCancel(port, testId);
      this.finishProviderTest(testId, { state: 'failed', reason: 'timeout' });
    }, 35_000);
    this.providerTests.set(testId, { port, requestId, resolve: resolveResult, timeout });

    try {
      port.postMessage({
        version: settingsProtocolVersion,
        requestId,
        kind: 'settings.provider-test.start',
        testId,
        providerId,
        providerRevision,
      });
    } catch {
      this.connectionLost(port);
    }

    return {
      testId,
      result,
      cancel: () => {
        if (!this.providerTests.has(testId)) return;
        this.sendProviderTestCancel(port, testId);
        this.finishProviderTest(testId, { state: 'cancelled' });
      },
    };
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    if (this.latest) listener(this.latest);
    return () => this.listeners.delete(listener);
  }
  isConnected(): boolean {
    return this.port !== undefined;
  }
  close(): void {
    this.cancelReconnect();
    if (this.port) this.connectionLost(this.port, false);
  }

  private request(body: RequestBody): Promise<SettingsView> {
    let port: SettingsPort;
    try {
      port = this.port ?? this.openPort();
    } catch {
      this.publish(unavailable);
      this.scheduleReconnect();
      return Promise.resolve(unavailable);
    }

    const requestId = crypto.randomUUID();
    return new Promise((resolve) => {
      const timeout = setTimeout(() => this.connectionLost(port), 8000);
      this.pending.set(requestId, {
        kind: body.kind,
        observedRevision: this.revision,
        resolve,
        timeout,
      });
      try {
        port.postMessage({ ...body, version: settingsProtocolVersion, requestId });
      } catch {
        this.connectionLost(port);
      }
    });
  }

  private openPort(): SettingsPort {
    this.cancelReconnect();
    const port = this.connect();
    port.onMessage.addListener((payload) => this.receive(port, payload));
    port.onDisconnect.addListener(() => this.connectionLost(port));
    this.port = port;
    return port;
  }

  private receive(port: SettingsPort, payload: unknown): void {
    if (port !== this.port) return;

    const parsed = settingsResponseSchema.safeParse(payload);
    if (!parsed.success) return;
    const message = parsed.data;

    if (message.kind === 'settings.changed') {
      this.publish(message.view);
      return;
    }

    if (message.kind === 'settings.model-list.result') return;
    if (message.kind === 'settings.provider-test.result') {
      const pendingTest = this.providerTests.get(message.testId);
      if (!pendingTest || pendingTest.port !== port || pendingTest.requestId !== message.requestId)
        return;
      this.finishProviderTest(message.testId, message.outcome);
      return;
    }

    const pending = this.pending.get(message.requestId);
    if (!pending) return;
    this.pending.delete(message.requestId);
    clearTimeout(pending.timeout);
    const view = message.view;
    if (view.state === 'ready') {
      this.reconnectDelayMs = 250;
      this.publish(view);
      pending.resolve(view.revision < this.revision ? (this.latest ?? view) : view);
      return;
    }
    if (pending.kind === 'settings.get' && pending.observedRevision === this.revision) {
      this.publish(view);
    }
    pending.resolve(view);
  }

  private connectionLost(port: SettingsPort, reconnect = true): void {
    if (this.port !== port) return;

    this.port = undefined;
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timeout);
      pending.resolve(pending.kind === 'settings.get' ? unavailable : unconfirmed);
    }
    this.pending.clear();

    for (const [testId, pendingTest] of this.providerTests) {
      if (pendingTest.port === port) this.finishProviderTest(testId, { state: 'cancelled' });
    }

    try {
      port.disconnect();
    } catch {
      // The browser may have already closed this port.
    }
    this.publish(unavailable);
    if (reconnect) this.scheduleReconnect();
  }

  private scheduleReconnect(): void {
    if (this.listeners.size === 0 || this.reconnectTimer) return;
    const delay = this.reconnectDelayMs;
    this.reconnectDelayMs = Math.min(delay * 2, 8_000);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = undefined;
      if (this.listeners.size > 0 && !this.port) void this.getSettings();
    }, delay);
  }

  private cancelReconnect(): void {
    if (!this.reconnectTimer) return;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = undefined;
  }

  private sendProviderTestCancel(port: SettingsPort, testId: string): void {
    try {
      port.postMessage({
        version: settingsProtocolVersion,
        kind: 'settings.provider-test.cancel',
        testId,
      });
    } catch {
      this.connectionLost(port);
    }
  }

  private finishProviderTest(testId: string, outcome: ProviderTestOutcome): void {
    const pendingTest = this.providerTests.get(testId);
    if (!pendingTest) return;
    this.providerTests.delete(testId);
    clearTimeout(pendingTest.timeout);
    pendingTest.resolve(outcome);
  }

  private publish(view: SettingsView): void {
    if (view.state === 'ready') {
      if (view.revision < this.revision) return;
      if (
        this.latest?.state === 'ready' &&
        this.latest.revision === view.revision &&
        JSON.stringify(siteGrantsOf(this.latest)) === JSON.stringify(siteGrantsOf(view)) &&
        JSON.stringify(this.latest.translation?.providerAccesses) ===
          JSON.stringify(view.translation?.providerAccesses)
      ) {
        return;
      }
      this.revision = view.revision;
    }
    this.latest = view;
    for (const listener of this.listeners) listener(view);
  }
}

function siteGrantsOf(view: SettingsView): unknown {
  if (view.state !== 'ready' || !view.translation) return undefined;
  return 'siteGrants' in view.translation ? view.translation.siteGrants : undefined;
}
