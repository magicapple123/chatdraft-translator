/**
 * Print the compact, machine-derived context an agent needs before acting.
 * AGENTS.md is the only always-loaded file; records are searched on demand.
 */
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { dedicatedSiteIds, hostPermissionForSite } from '../src/dedicated-sites.ts';
import { agentGates } from './agent-gates.ts';
import { readContextMap, readReleaseStatus } from './agent-context-model.ts';

interface GitFacts {
  branch: string;
  head: string;
  dirtyFiles: number;
}

function readGitFacts(root: string): GitFacts {
  try {
    const git = (...args: string[]) =>
      execFileSync('git', ['-C', root, ...args], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
    const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
    const head = git('rev-parse', '--short', 'HEAD');
    const status = git('status', '--porcelain');
    return { branch, head, dirtyFiles: status ? status.split('\n').length : 0 };
  } catch {
    return { branch: 'unavailable', head: 'unavailable', dirtyFiles: 0 };
  }
}

export async function buildAgentContext(root = process.cwd()): Promise<string> {
  const [map, release, packageJson, git] = await Promise.all([
    readContextMap(root),
    readReleaseStatus(root),
    readFile(join(root, 'package.json'), 'utf8').then(
      (text) => JSON.parse(text) as { version: string },
    ),
    Promise.resolve(readGitFacts(root)),
  ]);
  const siteLine = dedicatedSiteIds
    .map((site) => `${site} → ${hostPermissionForSite(site)}`)
    .join('; ');
  const lines = [
    '# ChatDraft Translator agent context',
    '',
    `Checkout: branch \`${git.branch}\` · HEAD \`${git.head}\` · working tree ${git.dirtyFiles === 0 ? 'clean' : `${git.dirtyFiles} changed path(s)`}.`,
    `Package version \`${packageJson.version}\` · GitHub Release ${release.githubRelease}.`,
    `Edge Add-ons: **${release.edgeAddOns}** · Chrome Web Store: **${release.chromeWebStore}**.`,
    `Dedicated sites (source registry): ${siteLine}. Universal Mode is a separate opt-in path.`,
    '',
    '## Gates',
    'Local umbrella: `pnpm verify:agent`. Hosted CI also runs the installed-browser job and scenario report.',
    `Core: ${agentGates
      .filter((gate) => gate.local)
      .map((gate) => '`pnpm ' + gate.script + '`')
      .join(' ')}`,
    `Cloud: ${agentGates
      .filter((gate) => !gate.local)
      .map((gate) => '`pnpm ' + gate.script + '`')
      .join(' ')}`,
    '',
    '## Read only what this task needs',
    ...map.routes.map((route) => `- ${route.topic}: ${route.paths.join(', ')}`),
    '',
    '## Records and history',
    `State: ${map.state.join(', ')}.`,
    'The state files and PHASE_*/verification/live records are append-only evidence. Do not preload them; search for the latest heading or fact you need.',
    'Context model: docs/agent/CONTEXT.md. Release note: ' + release.note,
  ];
  return lines.join('\n') + '\n';
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { json: { type: 'boolean', default: false } } });
  const root = process.cwd();
  const context = await buildAgentContext(root);
  if (values.json) {
    const [map, release] = await Promise.all([readContextMap(root), readReleaseStatus(root)]);
    process.stdout.write(
      JSON.stringify(
        {
          context,
          contextBytes: Buffer.byteLength(context),
          alwaysLoad: map.alwaysLoad,
          budgets: map.budgets,
          release,
          gates: agentGates,
        },
        null,
        2,
      ) + '\n',
    );
  } else {
    process.stdout.write(context);
  }
}

if (fileURLToPath(import.meta.url) === process.argv[1]) await main();
