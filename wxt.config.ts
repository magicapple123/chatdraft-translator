import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifestVersion: 3,
  publicDir: 'assets/brand/extension',
  manifest: {
    name: 'ChatDraft Translator',
    description:
      'AI draft translation in your chat composer. Use your own OpenAI-compatible provider, preview, replace, undo — you always send.',
    action: {
      default_icon: { 16: 'icon/16.png', 32: 'icon/32.png' },
    },
    permissions: ['storage', 'activeTab', 'scripting'],
    commands: {
      'translate-draft': {
        suggested_key: { default: 'Ctrl+Shift+9' },
        description: 'Translate focused draft',
      },
      'suggest-reply': {
        suggested_key: { default: 'Ctrl+Shift+7' },
        description: 'Suggest a reply',
      },
      'find-emoji': {
        suggested_key: { default: 'Ctrl+Shift+6' },
        description: 'Find emoji for the draft',
      },
      'undo-translation': {
        suggested_key: { default: 'Ctrl+Shift+8' },
        description: 'Undo draft translation',
      },
    },
    optional_host_permissions: [
      'https://*/*',
      'http://localhost/*',
      'http://127.0.0.1/*',
      'http://[::1]/*',
    ],
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
