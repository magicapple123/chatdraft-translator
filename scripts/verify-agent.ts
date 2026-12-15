/**
 * Run every local non-branded gate in registry order. Hosted CI additionally
 * runs the installed Chrome/Edge suite and validates its scenario report.
 */
import { spawnSync } from 'node:child_process';

import { agentGates } from './agent-gates.ts';

for (const gate of agentGates.filter((candidate) => candidate.local)) {
  process.stdout.write(`\n[agent gate] pnpm ${gate.script} — ${gate.proves}\n`);
  const result = spawnSync(
    process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    ['run', gate.script],
    {
      stdio: 'inherit',
      shell: process.platform === 'win32',
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    console.error(`\n[agent gate] failed: pnpm ${gate.script}`);
    process.exit(result.status ?? 1);
  }
}
process.stdout.write(
  '\nverify:agent passed. Hosted CI also runs pnpm test:e2e:branded and the scenario report.\n',
);
