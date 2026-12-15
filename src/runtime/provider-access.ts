import { describeProviderEndpoint } from '../settings/provider-record';
import type { ProviderDisclosure, SettingsRecord } from '../settings/settings-record';
import type { SettingsMutation, SettingsStore } from '../settings/settings-store';
import type { ProviderDestination } from '../translation/provider';
import type { ProviderAccessView } from './settings-protocol';

interface ProviderPermissions {
  contains(permissions: { origins: string[] }): Promise<boolean>;
  onAdded: { addListener(listener: () => void): void };
  onRemoved: { addListener(listener: () => void): void };
}

function selectedDestination(record: SettingsRecord) {
  const provider = record.providers.find(({ id }) => id === record.defaultProviderId);
  if (!provider) return undefined;
  const endpoint = describeProviderEndpoint(provider.baseUrl);
  if (!endpoint) return undefined;
  const { protocol, hostname } = new URL(endpoint);
  return { provider, endpoint, origin: `${protocol}//${hostname}/*` };
}

function matchesSaved(
  record: SettingsRecord,
  { configurationId, configurationRevision, endpoint }: ProviderDestination,
) {
  const provider = record.providers.find(({ id }) => id === configurationId);
  if (!provider) return undefined;
  const currentEndpoint = describeProviderEndpoint(provider.baseUrl);
  if (provider.revision !== configurationRevision || currentEndpoint !== endpoint) return undefined;
  const { protocol, hostname } = new URL(currentEndpoint);
  return { provider, endpoint: currentEndpoint, origin: `${protocol}//${hostname}/*` };
}

function matchesSelected(record: SettingsRecord, destination: ProviderDestination) {
  const saved = matchesSaved(record, destination);
  return saved?.provider.id === record.defaultProviderId ? saved : undefined;
}

/** Trusted worker gate. Browser host patterns may also cover other ports and paths. */
export class ProviderAccess {
  private permissionRevision = 0;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly store: SettingsStore,
    private readonly permissions: ProviderPermissions,
  ) {
    const notify = () => {
      this.permissionRevision += 1;
      for (const listener of this.listeners) listener();
    };
    permissions.onAdded.addListener(notify);
    permissions.onRemoved.addListener(notify);
  }

  onPermissionChange(listener: () => void): void {
    this.listeners.add(listener);
  }

  async describe(record: SettingsRecord): Promise<ProviderAccessView | undefined> {
    const selected = selectedDestination(record);
    if (!selected) return undefined;
    return this.describeProvider(record, selected.provider.id);
  }

  async describeProvider(
    record: SettingsRecord,
    providerId: string,
  ): Promise<ProviderAccessView | undefined> {
    const selected = record.providers.find(({ id }) => id === providerId);
    if (!selected) return undefined;
    const endpoint = describeProviderEndpoint(selected.baseUrl);
    if (!endpoint) return undefined;
    const { protocol, hostname } = new URL(endpoint);
    const origin = `${protocol}//${hostname}/*`;
    const granted = await this.contains(origin);
    if (granted === undefined) return { state: 'unavailable' };
    if (record.providerDisclosures[selected.id] !== endpoint) {
      return { state: 'needs-disclosure', origin };
    }
    return { state: granted ? 'allowed' : 'needs-grant', origin };
  }

  async acknowledge(
    input: ProviderDisclosure,
    expectedRevision: number,
  ): Promise<SettingsMutation> {
    const current = await this.store.read();
    if (current.state === 'error') return current;
    const selected = matchesSaved(current.record, {
      configurationId: input.providerId,
      configurationRevision: input.providerRevision,
      endpoint: input.endpoint,
    });
    if (!selected || current.record.revision !== expectedRevision) {
      return { state: 'error', code: 'SETTINGS_CONFLICT' };
    }
    if (!(await this.contains(selected.origin))) {
      return { state: 'error', code: 'SETTINGS_UNAVAILABLE' };
    }
    return this.store.acknowledgeProvider(input, expectedRevision);
  }

  /** Call immediately before egress with the exact endpoint and configuration in the request. */
  async authorize(destination: ProviderDestination, signal: AbortSignal): Promise<boolean> {
    return this.authorizeDestination(destination, signal, true);
  }

  async authorizeSavedProvider(
    destination: ProviderDestination,
    signal: AbortSignal,
  ): Promise<boolean> {
    return this.authorizeDestination(destination, signal, false);
  }

  private async authorizeDestination(
    destination: ProviderDestination,
    signal: AbortSignal,
    defaultOnly: boolean,
  ): Promise<boolean> {
    if (signal.aborted) return false;
    const initial = await this.store.read();
    if (initial.state === 'error') return false;
    const selected = defaultOnly
      ? matchesSelected(initial.record, destination)
      : matchesSaved(initial.record, destination);
    if (
      !selected ||
      initial.record.providerDisclosures[selected.provider.id] !== selected.endpoint
    ) {
      return false;
    }
    const observedPermissionRevision = this.permissionRevision;
    if (!(await this.contains(selected.origin))) return false;
    // Settings can change while the browser resolves the async permission query.
    const latest = await this.store.read();
    return (
      !signal.aborted &&
      observedPermissionRevision === this.permissionRevision &&
      latest.state === 'ready' &&
      (defaultOnly
        ? matchesSelected(latest.record, destination) !== undefined
        : matchesSaved(latest.record, destination) !== undefined) &&
      latest.record.providerDisclosures[selected.provider.id] === selected.endpoint
    );
  }

  private async contains(origin: string): Promise<boolean | undefined> {
    const revision = this.permissionRevision;
    try {
      const granted = await this.permissions.contains({ origins: [origin] });
      return this.permissionRevision === revision ? granted : undefined;
    } catch {
      return undefined;
    }
  }
}
