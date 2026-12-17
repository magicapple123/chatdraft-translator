import { resolveChatCompletionsEndpoint } from '../translation/openai/endpoint';
import { providerIcons, type ProviderIconData } from './provider-icons-data';

export type ProviderIcon = ProviderIconData;

const domainIcons: readonly (readonly [readonly string[], keyof typeof providerIcons])[] = [
  [['deepseek.com'], 'deepseek'],
  [['openai.com', 'chatgpt.com'], 'openai'],
  [['anthropic.com', 'claude.ai'], 'anthropic'],
  [
    [
      'generativelanguage.googleapis.com',
      'gemini.google.com',
      'aistudio.google.com',
      'ai.google.dev',
    ],
    'googlegemini',
  ],
  [['x.ai'], 'x'],
  [['mistral.ai'], 'mistralai'],
  [['openrouter.ai'], 'openrouter'],
  [['perplexity.ai'], 'perplexity'],
  [['moonshot.cn', 'moonshot.ai', 'kimi.com'], 'moonshotai'],
  [['qwen.ai', 'qwenlm.ai'], 'qwen'],
  [['minimax.chat', 'minimaxi.com', 'minimax.io'], 'minimax'],
  [['dashscope.aliyuncs.com', 'dashscope-intl.aliyuncs.com'], 'alibabacloud'],
  [['baidubce.com'], 'baidu'],
  [['volces.com', 'volcengine.com'], 'bytedance'],
  [['integrate.api.nvidia.com'], 'nvidia'],
  [['groq.com'], 'groq'],
  [['siliconflow.cn', 'siliconflow.com'], 'siliconcloud'],
  [['bigmodel.cn', 'zhipuai.cn'], 'zhipu'],
  [['hunyuan.cloud.tencent.com', 'hunyuan.tencent.com'], 'hunyuan'],
];

const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
const loopbackPortIcons: Readonly<Record<string, keyof typeof providerIcons>> = {
  '11434': 'ollama',
  '1234': 'lmstudio',
};

function hostMatches(host: string, domain: string): boolean {
  return host === domain || host.endsWith('.' + domain);
}

/**
 * Maps a Provider icon from its validated endpoint hostname only.
 * Returns undefined for invalid base URLs and unknown hosts (caller renders the generic cube).
 */
export function providerIconFor(baseUrl: string): ProviderIcon | undefined {
  let endpoint: URL;
  try {
    endpoint = resolveChatCompletionsEndpoint(baseUrl.trim());
  } catch {
    return undefined;
  }
  const host = endpoint.hostname.toLowerCase();
  if (loopbackHosts.has(host)) {
    const icon = loopbackPortIcons[endpoint.port];
    return icon ? providerIcons[icon] : undefined;
  }
  for (const [domains, icon] of domainIcons) {
    if (domains.some((domain) => hostMatches(host, domain))) return providerIcons[icon];
  }
  return undefined;
}

export function ProviderIcon({ baseUrl, className }: { baseUrl: string; className?: string }) {
  const icon = providerIconFor(baseUrl);
  return (
    <span
      className={className ? 'tile ' + className : 'tile'}
      data-provider-icon={icon?.id ?? 'generic'}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        {icon ? (
          <path d={icon.path} fill={icon.color} />
        ) : (
          <path
            d="M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </span>
  );
}
