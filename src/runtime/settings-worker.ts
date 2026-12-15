import {
  dedicatedSiteDefinitions,
  dedicatedSiteIds,
  type DedicatedSiteId,
} from '../dedicated-sites';
import type { SettingsMutation, SettingsStore } from '../settings/settings-store';
import { summarizeProvider } from '../settings/provider-record';
import type { ProviderAccess } from './provider-access';
import {
  settingsPortName,
  settingsProtocolVersion,
  settingsRequestSchema,
  type ProviderTestOutcome,
  type ProviderAccessView,
  type SettingsRequest,
  type SettingsPort,
  type SettingsResponse,
  type SettingsView,
  type SiteGrants,
} from './settings-protocol';

interface SettingsPages {
  extensionId: string;
  origin: string;
  optionsUrl: string;
  popupUrl: string;
}

interface ProviderTestRunner {
  test(
    providerId: string,
    providerRevision: number,
    signal: AbortSignal,
  ): Promise<ProviderTestOutcome>;
}

interface ProviderTestJob {
  readonly providerId: string;
  readonly controller: AbortController;
}

interface SettingsParticipant {
  readonly canWrite: boolean;
  readonly tests: Map<string, ProviderTestJob>;
}

export function createSettingsWorker(
  store: SettingsStore,
  pages: SettingsPages,
  providerAccess?: ProviderAccess,
  siteGrant?: (site: DedicatedSiteId) => Promise<boolean>,
  providerTests?: ProviderTestRunner,
) {
  const participants = new Map<SettingsPort, SettingsParticipant>();

  function disconnectParticipant(port: SettingsPort): void {
    const participant = participants.get(port);
    if (!participant) return;
    for (const job of participant.tests.values()) job.controller.abort();
    participants.delete(port);
  }

  function cancelTests(providerId?: string): void {
    for (const participant of participants.values()) {
      for (const job of participant.tests.values()) {
        if (providerId === undefined || job.providerId === providerId) job.controller.abort();
      }
    }
  }

  function reply(port: SettingsPort, payload: SettingsResponse): void {
    if (!participants.has(port)) return;
    try {
      port.postMessage(payload);
    } catch {
      disconnectParticipant(port);
    }
  }

  async function publish(result: SettingsMutation, optionsOnly = false): Promise<void> {
    const options = await settingsView(result, true, providerAccess, siteGrant);
    if (options.state !== 'ready') return;
    const popup = { state: options.state, revision: options.revision, uiLocale: options.uiLocale };
    for (const [port, participant] of participants) {
      if (participant.canWrite || !optionsOnly) {
        reply(port, {
          version: settingsProtocolVersion,
          kind: 'settings.changed',
          view: participant.canWrite ? options : popup,
        });
      }
    }
  }

  providerAccess?.onPermissionChange(() => {
    cancelTests();
    if ([...participants.values()].some(({ canWrite }) => canWrite)) {
      void store.read().then((result) => publish(result, true));
    }
  });

  async function receive(port: SettingsPort, payload: unknown): Promise<void> {
    const participant = participants.get(port);
    if (!participant) return;
    const parsed = settingsRequestSchema.safeParse(payload);
    if (!parsed.success || (parsed.data.kind !== 'settings.get' && !participant.canWrite)) {
      disconnectParticipant(port);
      port.disconnect();
      return;
    }

    const request = parsed.data;
    if (request.kind === 'settings.provider-test.cancel') {
      participant.tests.get(request.testId)?.controller.abort();
      return;
    }
    if (request.kind === 'settings.provider-test.start') {
      startProviderTest(port, participant, request);
      return;
    }

    let result: SettingsMutation;
    switch (request.kind) {
      case 'settings.get':
        result = await store.read();
        break;
      case 'settings.update': {
        const enabling = dedicatedSiteIds.filter(
          (site) => request.patch[dedicatedSiteDefinitions[site].preferenceKey] === true,
        );
        const granted = await Promise.all(enabling.map((site) => siteGrant?.(site) ?? false));
        result = granted.every(Boolean)
          ? await store.updatePreferences(request.patch, request.expectedRevision)
          : { state: 'error', code: 'SETTINGS_UNAVAILABLE' };
        break;
      }
      case 'settings.provider':
        result = await store.updateProvider(request.change, request.expectedRevision);
        break;
      case 'settings.provider.acknowledge':
        result = providerAccess
          ? await providerAccess.acknowledge(request.disclosure, request.expectedRevision)
          : { state: 'error', code: 'SETTINGS_UNAVAILABLE' };
        break;
    }

    if (
      request.kind === 'settings.provider' &&
      result.state === 'ready' &&
      result.record.revision > request.expectedRevision &&
      (request.change.operation === 'edit' || request.change.operation === 'delete')
    ) {
      cancelTests(request.change.id);
    }

    if (
      request.kind !== 'settings.get' &&
      result.state === 'ready' &&
      result.record.revision > request.expectedRevision
    ) {
      await publish(result);
    }

    reply(port, {
      version: settingsProtocolVersion,
      kind: 'settings.result',
      requestId: request.requestId,
      view: await settingsView(result, participant.canWrite, providerAccess, siteGrant),
    });
  }

  function startProviderTest(
    port: SettingsPort,
    participant: SettingsParticipant,
    request: Extract<SettingsRequest, { kind: 'settings.provider-test.start' }>,
  ): void {
    if (participant.tests.has(request.testId)) {
      port.disconnect();
      return;
    }
    const controller = new AbortController();
    const job = {
      providerId: request.providerId,
      controller,
    };
    participant.tests.set(request.testId, job);
    void (
      providerTests?.test(request.providerId, request.providerRevision, controller.signal) ??
      Promise.resolve({ state: 'failed', reason: 'service' } as const)
    )
      .catch(() => ({ state: 'failed', reason: 'service' }) as const)
      .then((outcome) => {
        if (
          participants.get(port) !== participant ||
          participant.tests.get(request.testId) !== job
        ) {
          return;
        }
        participant.tests.delete(request.testId);
        reply(port, {
          version: settingsProtocolVersion,
          kind: 'settings.provider-test.result',
          requestId: request.requestId,
          testId: request.testId,
          outcome,
        });
      });
  }

  return function connect(port: SettingsPort): void {
    if (port.name !== settingsPortName) return;
    const sender = port.sender;
    if (
      !sender ||
      sender.id !== pages.extensionId ||
      (sender.origin !== undefined && sender.origin !== pages.origin) ||
      (sender.frameId !== undefined && sender.frameId !== 0) ||
      (sender.documentLifecycle !== undefined && sender.documentLifecycle !== 'active')
    ) {
      port.disconnect();
      return;
    }

    const canWrite = sender.url === pages.optionsUrl;
    if (!canWrite && sender.url !== pages.popupUrl) {
      port.disconnect();
      return;
    }

    const participant: SettingsParticipant = { canWrite, tests: new Map() };
    participants.set(port, participant);
    port.onDisconnect.addListener(() => disconnectParticipant(port));
    port.onMessage.addListener((payload) => {
      void receive(port, payload);
    });
  };
}

async function settingsView(
  result: SettingsMutation,
  options: boolean,
  access?: ProviderAccess,
  siteGrant?: (site: DedicatedSiteId) => Promise<boolean>,
): Promise<SettingsView> {
  if (result.state === 'error') return result;
  const {
    preferences: { uiLocale, ...translation },
    revision,
    providers,
    defaultProviderId,
  } = result.record;
  let providerAccesses: Record<string, ProviderAccessView> | undefined;
  if (options && access) {
    providerAccesses = {};
    for (const { id } of providers) {
      const state = await access.describeProvider(result.record, id);
      if (state) providerAccesses[id] = state;
    }
  }
  let siteGrants: SiteGrants | undefined;
  if (options && siteGrant) {
    const granted = await Promise.all(
      dedicatedSiteIds.map(async (site) => (await siteGrant?.(site)) === true),
    );
    siteGrants = { discord: granted[0] === true, instagram: granted[1] === true };
  }
  return {
    state: 'ready',
    revision,
    uiLocale,
    ...(options && {
      translation: {
        preferences: translation,
        providers: providers.map(summarizeProvider),
        defaultProviderId,
        ...(providerAccesses && { providerAccesses }),
        ...(siteGrants && { siteGrants }),
      },
    }),
  };
}
