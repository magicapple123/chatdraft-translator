import { describe, expect, it } from 'vitest';

import { readSettingsRecord } from '../../src/settings/settings-migrations';
import { newProviderSchema, summarizeProvider } from '../../src/settings/provider-record';
import { validateSettingsRecord } from '../../src/settings/settings-record';

const localProvider = {
  name: 'Local',
  baseUrl: 'http://127.0.0.1:8080',
  model: 'fixture',
  apiKey: 'synthetic-key',
};

describe('provider record validation', () => {
  it.each([
    'http://api.example.test',
    'http://192.168.0.9',
    'https://api.example.test/v1/chat/completions',
    'https://api.example.test/?key=x',
  ])('rejects an unsupported Provider destination', (baseUrl) => {
    expect(newProviderSchema.safeParse({ ...localProvider, baseUrl }).success).toBe(false);
  });

  it('projects a local Provider destination without projecting its key', () => {
    const provider = { ...localProvider, id: crypto.randomUUID(), revision: 1 };
    expect(summarizeProvider(provider)).toEqual({
      id: provider.id,
      revision: 1,
      name: 'Local',
      model: 'fixture',
      baseUrl: localProvider.baseUrl,
      endpoint: 'http://127.0.0.1:8080/v1/chat/completions',
      hasApiKey: true,
    });
    expect(newProviderSchema.safeParse({ ...localProvider, apiKey: 'space in key' }).success).toBe(
      false,
    );
  });

  it('rejects duplicate or orphaned Provider identities in the persisted envelope', () => {
    const initial = readSettingsRecord(undefined);
    if (initial.state !== 'ready') throw new Error('Missing fresh record');
    const provider = { ...localProvider, id: crypto.randomUUID(), revision: 1 };
    const record = { ...initial.record, providers: [provider], defaultProviderId: provider.id };
    expect(readSettingsRecord(record)).toEqual({ state: 'ready', record });
    expect(readSettingsRecord({ ...record, providers: [] }).state).toBe('error');
    expect(validateSettingsRecord({ ...record, providers: [provider, provider] }).state).toBe(
      'error',
    );
  });
});
