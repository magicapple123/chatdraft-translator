import { fetchModelList } from './model-list-service';
import {
  settingsProtocolVersion,
  type ModelListOutcome,
  type SettingsRequest,
  type SettingsResponse,
} from './settings-protocol';

export interface ModelListPermissions {
  contains(permissions: { origins: string[] }): Promise<boolean>;
}

type ModelListStartRequest = Extract<SettingsRequest, { kind: 'settings.model-list.start' }>;

type ModelListResultMessage = Extract<SettingsResponse, { kind: 'settings.model-list.result' }>;

export function createModelListJobs(permissions?: ModelListPermissions) {
  const jobs = new Map<object, Map<string, AbortController>>();

  function clear(port: object): void {
    const portJobs = jobs.get(port);
    if (!portJobs) return;
    for (const controller of portJobs.values()) controller.abort();
    jobs.delete(port);
  }

  function cancel(port: object, listId: string): void {
    const portJobs = jobs.get(port);
    const controller = portJobs?.get(listId);
    if (!controller) return;
    portJobs?.delete(listId);
    controller.abort();
  }

  function start(
    port: object,
    request: ModelListStartRequest,
    deliver: (message: ModelListResultMessage) => void,
  ): void {
    const portJobs = jobs.get(port) ?? new Map<string, AbortController>();
    jobs.set(port, portJobs);
    if (portJobs.has(request.listId)) return;
    const controller = new AbortController();
    portJobs.set(request.listId, controller);
    void fetchModelList(
      { baseUrl: request.baseUrl, apiKey: request.apiKey },
      { permissions },
      controller.signal,
    )
      .catch<ModelListOutcome>(() => ({ state: 'failed', reason: 'service' }))
      .then((outcome) => {
        if (jobs.get(port)?.get(request.listId) !== controller) return;
        jobs.get(port)?.delete(request.listId);
        if (jobs.get(port)?.size === 0) jobs.delete(port);
        deliver({
          version: settingsProtocolVersion,
          kind: 'settings.model-list.result',
          requestId: request.requestId,
          listId: request.listId,
          outcome,
        });
      });
  }

  return { start, cancel, clear };
}
