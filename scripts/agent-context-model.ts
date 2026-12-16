import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';

import { z } from 'zod';

export const contextMapSchema = z.strictObject({
  schemaVersion: z.literal(1),
  alwaysLoad: z.array(z.string().min(1)).min(1),
  generated: z.array(z.string().min(1)).min(1),
  budgets: z.strictObject({
    agentsBytes: z.number().int().positive(),
    generatedBytes: z.number().int().positive(),
    preloadBytes: z.number().int().positive(),
  }),
  routes: z
    .array(
      z.strictObject({
        topic: z.string().min(1),
        paths: z.array(z.string().min(1)).min(1),
      }),
    )
    .min(1),
  state: z.array(z.string().min(1)).min(1),
  historyPatterns: z.array(z.string().min(1)).min(1),
  publicPatterns: z.array(z.string().min(1)).min(1),
});

export type AgentContextMap = z.infer<typeof contextMapSchema>;

export const releaseStatusSchema = z.strictObject({
  schemaVersion: z.literal(1),
  asOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/u),
  version: z.string().min(1),
  releaseTag: z.string().min(1),
  githubRelease: z.string().url(),
  edgeAddOns: z.enum(['not_submitted', 'in_review', 'published']),
  chromeWebStore: z.enum(['not_submitted', 'in_review', 'published']),
  note: z.string().min(1),
});

export type ReleaseStatus = z.infer<typeof releaseStatusSchema>;

export async function readContextMap(root = process.cwd()): Promise<AgentContextMap> {
  return contextMapSchema.parse(
    JSON.parse(await readFile(join(root, 'docs/agent/context-map.json'), 'utf8')),
  );
}

export async function readReleaseStatus(root = process.cwd()): Promise<ReleaseStatus> {
  return releaseStatusSchema.parse(
    JSON.parse(await readFile(join(root, 'docs/development/RELEASE_STATUS.json'), 'utf8')),
  );
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

export function globToRegExp(pattern: string): RegExp {
  let source = '';
  for (let index = 0; index < pattern.length;) {
    if (pattern.startsWith('**/', index)) {
      source += '(?:.*/)?';
      index += 3;
    } else if (pattern.startsWith('**', index)) {
      source += '.*';
      index += 2;
    } else if (pattern[index] === '*') {
      source += '[^/]*';
      index += 1;
    } else {
      source += escapeRegExp(pattern[index] ?? '');
      index += 1;
    }
  }
  return new RegExp('^' + source + '$', 'u');
}

export type DocumentClass =
  'agent-entry' | 'task-routed' | 'state' | 'public' | 'history' | 'unclassified';

export function classifyDocument(path: string, map: AgentContextMap): DocumentClass {
  const normalized = path.replaceAll('\\', '/');
  if (map.alwaysLoad.includes(normalized)) return 'agent-entry';
  if (
    map.routes.some((route) =>
      route.paths.some((pattern) => globToRegExp(pattern).test(normalized)),
    )
  ) {
    return 'task-routed';
  }
  if (map.state.includes(normalized)) return 'state';
  if (map.publicPatterns.some((pattern) => globToRegExp(pattern).test(normalized))) return 'public';
  if (map.historyPatterns.some((pattern) => globToRegExp(pattern).test(normalized)))
    return 'history';
  return 'unclassified';
}

async function walkMarkdown(directory: string): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (
        [
          '.git',
          'node_modules',
          '.output',
          '.wxt',
          'test-results',
          'playwright-report',
          'local-reference',
          'coverage',
          '.workbuddy',
        ].includes(entry.name)
      ) {
        continue;
      }
      files.push(...(await walkMarkdown(path)));
    } else if (entry.isFile() && entry.name.endsWith('.md')) files.push(path);
  }
  return files;
}

export async function discoverAgentDocuments(root = process.cwd()): Promise<string[]> {
  const absoluteRoot = resolve(root);
  return (await walkMarkdown(absoluteRoot))
    .map((file) => relative(absoluteRoot, file).replaceAll('\\', '/'))
    .sort();
}
