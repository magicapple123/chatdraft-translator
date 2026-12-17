import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';
import { z } from 'zod';

const packagedManifest = z.object({
  name: z.string(),
  manifest_version: z.number(),
  permissions: z.array(z.string()),
  background: z.object({ service_worker: z.literal('background.js') }).strict(),
  action: z.object({ default_popup: z.literal('popup.html') }),
  options_ui: z.object({ page: z.literal('options.html'), open_in_tab: z.literal(true) }),
});

describe.each(['chrome-mv3', 'edge-mv3'])('%s package', (target) => {
  it('declares optional Provider hosts and keeps installation privileges scoped', async () => {
    const directory = resolve('.output', target);
    const raw: unknown = JSON.parse(await readFile(resolve(directory, 'manifest.json'), 'utf8'));
    const manifest = packagedManifest.parse(raw);
    expect(manifest.name).toBe('ChatDraft Translator');
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.permissions).toEqual(['storage', 'activeTab', 'scripting']);
    expect(raw).toHaveProperty('commands', {
      'translate-draft': {
        description: 'Translate focused draft',
        suggested_key: { default: 'Ctrl+Shift+9' },
      },
      'suggest-reply': {
        description: 'Suggest a reply',
        suggested_key: { default: 'Ctrl+Shift+7' },
      },
      'find-emoji': {
        description: 'Find emoji for the draft',
        suggested_key: { default: 'Ctrl+Shift+6' },
      },
      'undo-translation': {
        description: 'Undo draft translation',
        suggested_key: { default: 'Ctrl+Shift+8' },
      },
    });
    expect(raw).toHaveProperty('optional_host_permissions', [
      'https://*/*',
      'http://localhost/*',
      'http://127.0.0.1/*',
      'http://[::1]/*',
    ]);

    for (const property of [
      'host_permissions',
      'optional_permissions',
      'content_scripts',
      'externally_connectable',
      'web_accessible_resources',
    ]) {
      expect(raw).not.toHaveProperty(property);
    }

    const pages = [
      manifest.background.service_worker,
      manifest.action.default_popup,
      manifest.options_ui.page,
      'universal-content.js',
    ];
    for (const entry of pages) {
      expect((await stat(resolve(directory, entry))).isFile()).toBe(true);
    }
  });

  it('ships isolated Settings styles and no unrelated generated utilities', async () => {
    const directory = resolve('.output', target, 'assets');
    const cssFiles = (await readdir(directory)).filter((file) => file.endsWith('.css'));
    expect(cssFiles.length).toBeGreaterThan(0);
    const optionsHtml = await readFile(resolve(directory, '..', 'options.html'), 'utf8');
    const linkedFiles = [...optionsHtml.matchAll(/href="\/assets\/([^"]+\.css)"/gu)].map(
      (match) => match[1] ?? '',
    );
    expect(linkedFiles.length).toBeGreaterThan(0);
    const optionsCss = (
      await Promise.all(linkedFiles.map((file) => readFile(resolve(directory, file), 'utf8')))
    ).join('\n');
    expect(optionsCss).toContain('.settings-dialog');
    expect(optionsCss).toContain('.provider-page-toolbar');
    expect(optionsCss).toContain('.styles');
    expect(optionsCss).toContain('.settings-toast');
    expect(optionsCss).not.toContain('.mx-auto');
    expect(optionsCss).not.toContain('--tw-');

    const stylesheets = await Promise.all(
      cssFiles.map((file) => readFile(resolve(directory, file), 'utf8')),
    );
    const css = stylesheets.join('\n');
    const testOnlyUtility = 'rotate-123';
    expect(css).not.toContain('.' + testOnlyUtility);
  });

  it('ships alpha-channel PNGs in the requested action and product icon sizes', async () => {
    const directory = resolve('.output', target);
    const raw: unknown = JSON.parse(await readFile(resolve(directory, 'manifest.json'), 'utf8'));
    expect(raw).toHaveProperty('action.default_icon', { 16: 'icon/16.png', 32: 'icon/32.png' });
    expect(raw).toHaveProperty('icons', {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    });

    for (const size of [16, 32, 48, 128]) {
      const png = await readFile(resolve(directory, 'icon', `${size}.png`));
      expect(png.toString('hex', 0, 8)).toBe('89504e470d0a1a0a');
      expect(png.toString('ascii', 12, 16)).toBe('IHDR');
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
      expect(png.readUInt8(25)).toBe(6);
    }
  });
});
