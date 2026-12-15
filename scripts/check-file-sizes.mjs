#!/usr/bin/env node
// Repository size governance: handwritten TypeScript, JavaScript and CSS source
// under src, tests, entrypoints and executable contract scripts. Keep the
// current tree within the 300-line limit; entrypoints must stay at or below 100.
import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';

const roots = ['src', 'tests', 'entrypoints', 'scripts'];
const extensions = new Set(['.ts', '.tsx', '.js', '.css']);
const softLimit = 300;
const entryLimit = 100;
const files = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (entry.isFile() && extensions.has(extname(entry.name))) files.push(path);
  }
}

for (const root of roots) await walk(root);
files.sort();

const rows = [];
for (const path of files) {
  const content = await readFile(path, 'utf8');
  const lines =
    content === '' ? 0 : content.split(/\r?\n/u).length - (content.endsWith('\n') ? 1 : 0);
  rows.push({ path: relative(process.cwd(), path).replaceAll('\\', '/'), lines });
}

const total = rows.reduce((sum, row) => sum + row.lines, 0);
const oversized = rows.filter((row) => row.lines > softLimit);
const oversizedEntries = rows.filter(
  (row) => row.path.startsWith('entrypoints/') && row.lines > entryLimit,
);

console.log(`Scanned ${rows.length} files, ${total} lines.`);
for (const row of rows.filter((item) => item.lines >= 290).sort((a, b) => b.lines - a.lines)) {
  console.log(`  ${String(row.lines).padStart(4)}  ${row.path}`);
}

if (oversized.length > 0) {
  console.error(`\n${oversized.length} file(s) exceed the ${softLimit}-line preference:`);
  for (const row of oversized) console.error(`  ${row.lines}  ${row.path}`);
}
if (oversizedEntries.length > 0) {
  console.error(`\n${oversizedEntries.length} entrypoint(s) exceed the ${entryLimit}-line limit:`);
  for (const row of oversizedEntries) console.error(`  ${row.lines}  ${row.path}`);
}
if (oversized.length > 0 || oversizedEntries.length > 0) {
  console.error('\nSplit the file or record an owner-approved exception before merging.');
  process.exit(1);
}
console.log('Source-size check passed (no file > 300 lines; no entrypoint > 100 lines).');
