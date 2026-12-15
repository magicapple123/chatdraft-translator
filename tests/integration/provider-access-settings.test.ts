import { describe, expect, it, vi } from 'vitest';

import { ProviderAccess } from '../../src/runtime/provider-access';
import type { SettingsRecord } from '../../src/settings/settings-record';
import { SettingsStore } from '../../src/settings/settings-store';

function memoryStorage(initial?: unknown) {
  let value = structuredClone(initial);
  return {
    read: vi.fn(async () => structuredClone(value)),
    write: vi.fn(async (record: SettingsRecord) => {
      value = structuredClone(record);
    }),
  };
}

describe('provider access settings', () => {
  it('keeps a non-default Provider independently disclosed and test-authorized', async () => {
    const store = new SettingsStore(memoryStorage());
    const fields = {
      name: 'Backup',
      baseUrl: 'https://backup.example.test/api',
      model: 'backup-model',
      apiKey: 'synthetic-backup-key',
    };
    const added = await store.updateProvider({ operation: 'add', fields }, 0);
    if (added.state !== 'ready') throw new Error('Expected the backup Provider.');
    const provider = added.record.providers[0];
    if (!provider) throw new Error('Expected the saved Provider record.');

    const access = new ProviderAccess(store, {
      contains: vi.fn(async () => true),
      onAdded: { addListener() {} },
      onRemoved: { addListener() {} },
    });
    const destination = {
      configurationId: provider.id,
      configurationRevision: provider.revision,
      endpoint: fields.baseUrl + '/chat/completions',
    };

    await expect(access.describeProvider(added.record, provider.id)).resolves.toEqual({
      state: 'needs-disclosure',
      origin: 'https://backup.example.test/*',
    });
    await expect(
      access.acknowledge(
        {
          providerId: provider.id,
          providerRevision: provider.revision,
          endpoint: destination.endpoint,
        },
        added.record.revision,
      ),
    ).resolves.toMatchObject({ state: 'ready' });
    await expect(
      access.authorizeSavedProvider(destination, new AbortController().signal),
    ).resolves.toBe(true);
    await expect(access.authorize(destination, new AbortController().signal)).resolves.toBe(false);
  });

  it.each(['edit', 'revoke'] as const)(
    'gates egress on disclosure and the browser grant, including a concurrent %s',
    async (change) => {
      const store = new SettingsStore(memoryStorage());
      const fields = {
        name: 'Loopback',
        baseUrl: 'http://127.0.0.1:38765/api',
        model: 'synthetic-model',
        apiKey: 'synthetic-key',
      };
      const endpoint = fields.baseUrl + '/chat/completions';
      const added = await store.updateProvider({ operation: 'add', fields }, 0);
      const provider = added.state === 'ready' ? added.record.providers[0] : undefined;
      if (!provider) throw new Error('Expected the fixture Provider');
      const providerId = provider.id;
      await store.updateProvider({ operation: 'select', id: providerId }, 1);
      const disclosure = { providerId, providerRevision: provider.revision, endpoint };
      const target = {
        configurationId: providerId,
        configurationRevision: provider.revision,
        endpoint,
      };
      const contains = vi.fn<() => Promise<boolean>>().mockResolvedValue(false);
      const onRemoved = vi.fn<(listener: () => void) => void>();
      const access = new ProviderAccess(store, {
        contains,
        onAdded: { addListener() {} },
        onRemoved: { addListener: onRemoved },
      });
      const signal = new AbortController().signal;

      await expect(access.acknowledge(disclosure, 2)).resolves.toEqual({
        state: 'error',
        code: 'SETTINGS_UNAVAILABLE',
      });
      contains.mockResolvedValue(true);
      await expect(access.authorize(target, signal)).resolves.toBe(false);
      await expect(access.acknowledge(disclosure, 2)).resolves.toMatchObject({
        record: { revision: 3, providerDisclosures: { [providerId]: endpoint } },
      });
      await expect(access.authorize(target, signal)).resolves.toBe(true);
      expect(contains).toHaveBeenLastCalledWith({ origins: ['http://127.0.0.1/*'] });
      await expect(
        access.authorize({ ...target, endpoint: endpoint + '/other' }, signal),
      ).resolves.toBe(false);

      const pending = Promise.withResolvers<boolean>();
      contains.mockClear().mockReturnValueOnce(pending.promise);
      const authorizing = access.authorize(target, signal);
      await vi.waitFor(() => expect(contains).toHaveBeenCalledOnce());
      if (change === 'edit') {
        await expect(
          store.updateProvider(
            {
              operation: 'edit',
              id: providerId,
              fields: { ...fields, baseUrl: fields.baseUrl + '2' },
            },
            3,
          ),
        ).resolves.toMatchObject({ record: { providerDisclosures: {} } });
        await expect(access.acknowledge(disclosure, 3)).resolves.toMatchObject({
          state: 'error',
          code: 'SETTINGS_CONFLICT',
        });
      } else {
        contains.mockResolvedValue(false);
        onRemoved.mock.calls[0]?.[0]();
      }
      pending.resolve(true);
      await expect(authorizing).resolves.toBe(false);
      await expect(access.authorize(target, signal)).resolves.toBe(false);
    },
  );
});
