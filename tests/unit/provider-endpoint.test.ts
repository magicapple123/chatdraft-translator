import { describe, expect, it } from 'vitest';

import { resolveChatCompletionsEndpoint } from '../../src/translation/openai/endpoint';

describe('Chat Completions endpoint resolution', () => {
  it.each([
    ['https://api.example.test', 'https://api.example.test/v1/chat/completions'],
    ['https://api.example.test/', 'https://api.example.test/v1/chat/completions'],
    ['https://API.example.test:7443/v2/', 'https://api.example.test:7443/v2/chat/completions'],
    [
      'https://api.example.test/team-2/api_v1.2',
      'https://api.example.test/team-2/api_v1.2/chat/completions',
    ],
    [
      'https://xn--bcher-kva.example.test/compat/v1',
      'https://xn--bcher-kva.example.test/compat/v1/chat/completions',
    ],
    ['http://localhost:11434', 'http://localhost:11434/v1/chat/completions'],
    ['http://127.0.0.1:8088/v3', 'http://127.0.0.1:8088/v3/chat/completions'],
    ['http://[::1]:8089/api/', 'http://[::1]:8089/api/chat/completions'],
    ['https://[::1]:9443', 'https://[::1]:9443/v1/chat/completions'],
  ])('constructs the exact endpoint for %s', (base, expected) => {
    expect(resolveChatCompletionsEndpoint(base).href).toBe(expected);
  });

  it.each([
    '',
    'api.example.test',
    '//api.example.test',
    'ftp://api.example.test',
    'https:/api.example.test',
    'https:///api.example.test',
    ' https://api.example.test',
    'https://api.example.test\n',
    'https://a\tpi.example.test',
    'https://api.example.test\u0000',
    'https://api.example.test\\v1',
    'https://name:password@api.example.test',
    'https://@api.example.test',
    'https://api%2eexample.test',
    'https://api.example.test?',
    'https://api.example.test#',
    'https://api.example.test/v1?token=example',
    'https://api.example.test:0',
    'https://api.example.test:00080',
    'https://api.example.test:65536',
    'https://api.example.test:',
    'https://api.example.test//v1',
    'https://api.example.test/team/../v1',
    'https://api.example.test/./v1',
    'https://api.example.test/%2E%2E/v1',
    'https://api.example.test/team%2Fv1',
    'https://api.example.test/v1/chat/completions',
    'https://api.example.test/v1/chat/completions/',
    'http://api.example.test',
    'http://192.168.10.11',
    'http://localhost.example.test',
    'http://localhost.',
    'http://localhost@api.example.test',
    'http://LOCALHOST',
    'http://127.1',
    'http://127.000.0.1',
    'http://127.0.0.2',
    'http://2130706433',
    'http://0x7f000001',
    'http://[0:0:0:0:0:0:0:1]',
    'http://[::ffff:127.0.0.1]',
    'http://[::2]',
  ])('rejects an unsupported or ambiguous base URL (%j)', (base) => {
    expect(() => resolveChatCompletionsEndpoint(base)).toThrow(
      expect.objectContaining({ code: 'PROVIDER_INVALID_CONFIGURATION' }),
    );
  });

  it('rejects an overlong path before parsing', () => {
    expect(() =>
      resolveChatCompletionsEndpoint('https://api.example.test/' + 'a'.repeat(2048)),
    ).toThrow(expect.objectContaining({ code: 'PROVIDER_INVALID_CONFIGURATION' }));
  });
});
