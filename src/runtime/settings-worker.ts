import {
  dedicatedSiteDefinitions,
  dedicatedSiteIds,
  type DedicatedSiteId,
} from '../dedicated-sites';
import type { SettingsMutation, SettingsStore } from '../settings/settings-store';
import type { ProviderAccess } from './provider-access';
import {
  settingsPortName,
  settingsProtocolVersion,
  settingsRequestSchema,
  type ProviderTestOutcome,
  type SettingsRequest,
  type SettingsPort,
  type SettingsResponse,
  type SettingsView,
} from './settings-protocol';

import { createModelListJobs, type ModelListPermissions } from './model-list-jobs';
import { matchesExtensionPageUrl } from './page-url';
import { popupAllowsRequest, settingsView, type ParticipantRole } from './settings-views';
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
  readonly role: ParticipantRole;
  readonly tests: Map<string, ProviderTestJob>;
}

export function createSettingsWorker(
  store: SettingsStore,
  pages: SettingsPages,
  providerAccess?: ProviderAccess,
  siteGrant?: (site: DedicatedSiteId) => Promise<boolean>,
  providerTests?: ProviderTestRunner,
  modelListPermissions?: ModelListPermissions,
) {
  const participants = new Map<SettingsPort, SettingsParticipant>();
  const modelLists = createModelListJobs(modelListPermissions);

  function disconnectParticipant(port: SettingsPort): void {
    const participant = participants.get(port);
    if (!participant) return;
    for (const job of participant.tests.values()) job.controller.abort();
    modelLists.clear(port);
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
    if (result.state !== 'ready') return;
    const optionsView = await settingsView(result, 'options', providerAccess, siteGrant);
    const needsPopup =
      !optionsOnly && [...participants.values()].some(({ role }) => role === 'popup');
    const popupView = needsPopup
      ? await settingsView(result, 'popup', providerAccess, siteGrant)
      : undefined;
    for (const [port, participant] of participants) {
      if (participant.role === 'options') {
        reply(port, {
          version: settingsProtocolVersion,
          kind: 'settings.changed',
          view: optionsView as Extract<SettingsView, { state: 'ready' }>,
        });
      } else if (popupView) {
        reply(port, {
          version: settingsProtocolVersion,
          kind: 'settings.changed',
          view: popupView as Extract<SettingsView, { state: 'ready' }>,
        });
      }
    }
  }

  providerAccess?.onPermissionChange(() => {
    cancelTests();
    const optionsConnected = [...participants.values()].some(({ role }) => role === 'options');
    if (optionsConnected) {
      void store.read().then((result) => {
        if (result.state === 'ready') return publish(result, false);
        return undefined;
      });
    }
  });

  async function receive(port: SettingsPort, payload: unknown): Promise<void> {
    const participant = participants.get(port);
    if (!participant) return;
    const parsed = settingsRequestSchema.safeParse(payload);
    if (!parsed.success) {
      disconnectParticipant(port);
      port.disconnect();
      return;
    }
    const request = parsed.data;
    if (participant.role === 'popup' && !popupAllowsRequest(request)) {
      disconnectParticipant(port);
      port.disconnect();
      return;
    }

    if (request.kind === 'settings.model-list.cancel') {
      modelLists.cancel(port, request.listId);
      return;
    }
    if (request.kind === 'settings.model-list.start') {
      modelLists.start(port, request, (payload) => reply(port, payload));
      return;
    }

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
      case 'settings.custom-style':
        result = await store.updateCustomStyle(request.change, request.expectedRevision);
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
      view: await settingsView(result, participant.role, providerAccess, siteGrant),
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

    const role: ParticipantRole | undefined = matchesExtensionPageUrl(sender.url, pages.optionsUrl)
      ? 'options'
      : matchesExtensionPageUrl(sender.url, pages.popupUrl)
        ? 'popup'
        : undefined;
    if (!role) {
      port.disconnect();
      return;
    }

    const participant: SettingsParticipant = { role, tests: new Map() };
    participants.set(port, participant);
    port.onDisconnect.addListener(() => disconnectParticipant(port));
    port.onMessage.addListener((payload) => {
      void receive(port, payload);
    });
  };
}
