import { describe, expect, it } from 'vitest';

import { providerIconFor } from '../../src/ui/provider-icons';

describe('provider icon host mapping', () => {
  it.each([
    ['https://api.deepseek.com', 'deepseek'],
    ['https://api.deepseek.com/v1', 'deepseek'],
    ['https://deepseek.com/v1', 'deepseek'],
    ['https://api.openai.com/v1', 'openai'],
    ['https://chatgpt.com/backend-api', 'openai'],
    ['https://api.anthropic.com/v1', 'anthropic'],
    ['https://generativelanguage.googleapis.com/v1beta', 'googlegemini'],
    ['https://api.x.ai/v1', 'x'],
    ['https://api.mistral.ai/v1', 'mistralai'],
    ['https://openrouter.ai/api/v1', 'openrouter'],
    ['https://api.perplexity.ai', 'perplexity'],
    ['https://api.moonshot.cn/v1', 'moonshotai'],
    ['https://api.moonshot.ai/v1', 'moonshotai'],
    ['https://dashscope.aliyuncs.com/compatible-mode/v1', 'alibabacloud'],
    ['https://qianfan.baidubce.com/v2', 'baidu'],
    ['https://ark.cn-beijing.volces.com/api/v3', 'bytedance'],
    ['https://integrate.api.nvidia.com/v1', 'nvidia'],
    ['https://api.minimax.chat/v1', 'minimax'],
    ['https://api.groq.com/openai/v1', 'groq'],
    ['https://open.bigmodel.cn/api/paas/v4', 'zhipu'],
    ['https://api.siliconflow.cn/v1', 'siliconcloud'],
    ['https://api.hunyuan.cloud.tencent.com/v1', 'hunyuan'],
  ])('maps %s to %s by validated host', (baseUrl, id) => {
    expect(providerIconFor(baseUrl)?.id).toBe(id);
  });

  it.each([
    ['http://localhost:11434', 'ollama'],
    ['http://127.0.0.1:11434/v1', 'ollama'],
    ['http://[::1]:11434/v1', 'ollama'],
    ['http://localhost:1234/v1', 'lmstudio'],
  ])('uses loopback ports for local services: %s', (baseUrl, id) => {
    expect(providerIconFor(baseUrl)?.id).toBe(id);
  });

  it.each([
    'https://api.deepseek.com.evil.test',
    'https://notdeepseek.com',
    'https://deepseek.com.evil.test/v1',
    'http://localhost:8080/v1',
    'http://127.0.0.1:9999',
    'https://example.test/v1',
    'https://api.groq.com.evil.test/openai/v1',
    'https://notbigmodel.cn/api/paas/v4',
    'https://siliconflow.cn.evil.test/v1',
  ])('falls back for unknown hosts or wrong label boundaries: %s', (baseUrl) => {
    expect(providerIconFor(baseUrl)).toBeUndefined();
  });

  it.each([
    '',
    'not a url',
    'http://api.deepseek.com',
    'https://user:pass@api.deepseek.com',
    'https://api.deepseek.com/?key=1',
    'https://api.deepseek.com/v1/chat/completions',
    'ftp://api.deepseek.com',
  ])('rejects invalid base URLs: %s', (baseUrl) => {
    expect(providerIconFor(baseUrl)).toBeUndefined();
  });

  it('ignores the user-visible service name because only baseUrl is accepted', () => {
    expect(providerIconFor('https://example.test/v1')).toBeUndefined();
  });
});
