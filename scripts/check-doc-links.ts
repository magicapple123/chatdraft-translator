#!/usr/bin/env node
// Validate relative Markdown links/images and GitHub-style heading anchors in repository docs.
// Usage: node scripts/check-doc-links.ts [repository-root]
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT_DOCS = ['AGENTS.md', 'README.md', 'README.zh-CN.md', 'CONTRIBUTING.md', 'SECURITY.md'];
const DOC_DIRS = ['.github', 'assets', 'docs'];
const SKIP_DIRS = new Set(['node_modules', '.output', '.wxt', 'local-reference']);
const EXTERNAL = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;
const MARKDOWN = /\.md$/i;
const HTML_TAGS = [
  [/<a\b[^>]*>/gi, /\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i, 'link'],
  [/<img\b[^>]*>/gi, /\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i, 'image'],
] as const;

export interface ExtractedLink {
  target: string;
  line: number;
  kind: 'link' | 'image';
}
export type FindingKind = 'missing-file' | 'missing-anchor';
export interface LinkFinding {
  file: string;
  line: number;
  kind: FindingKind;
  message: string;
}
export interface CheckReport {
  files: number;
  links: number;
  anchors: number;
  findings: LinkFinding[];
}

function blankSpan(text: string): string {
  return text.replace(/[^\n]/g, ' ');
}

function maskBlocks(markdown: string): string {
  const text = markdown
    .replace(/\r\n?/g, '\n')
    .replace(/^---[ \t]*\n(?:[\s\S]*?\n)?(?:---|\.\.\.)[ \t]*(?=\n|$)/, blankSpan);
  let fence = '';
  const lines = text.split('\n').map((line) => {
    if (fence) {
      const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line)?.[1] ?? '';
      if (close && close.charAt(0) === fence.charAt(0) && close.length >= fence.length) fence = '';
      return blankSpan(line);
    }
    const open = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    const marker = open?.[1] ?? '';
    if (open && marker && !(marker.charAt(0) === '`' && (open[2] ?? '').includes('`'))) {
      fence = marker;
      return blankSpan(line);
    }
    return line;
  });
  return lines.join('\n').replace(/<!--[\s\S]*?-->/g, blankSpan);
}

function maskInlineCode(text: string): string {
  return text.replace(/(?<!`)(`+)(?!`)([\s\S]*?)(?<!`)\1(?!`)/g, blankSpan);
}

function headingText(raw: string): string {
  return raw
    .replace(/(`+)([\s\S]*?)\1/g, '$2')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/\\(.)/g, '$1')
    .trim();
}

/** GitHub's base heading anchor: lowercase, drop punctuation/symbols, spaces to hyphens. */
export function githubHeadingSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}_ -]/gu, '')
    .replaceAll(' ', '-');
}

export function extractHeadingAnchors(markdown: string): string[] {
  const occurrences = new Map<string, number>();
  const anchors: string[] = [];
  for (const line of maskBlocks(markdown).split('\n')) {
    const match = /^ {0,3}#{1,6}(?:[ \t]+(.*?))?[ \t]*$/.exec(line);
    if (!match) continue;
    const text = headingText((match[1] ?? '').replace(/[ \t]+#+[ \t]*$/, ''));
    const base = githubHeadingSlug(text);
    let slug = base;
    while (occurrences.has(slug)) {
      occurrences.set(base, (occurrences.get(base) ?? 0) + 1);
      slug = `${base}-${occurrences.get(base)}`;
    }
    occurrences.set(slug, 0);
    anchors.push(slug);
  }
  return anchors;
}

function isEscaped(text: string, index: number): boolean {
  let slashes = 0;
  while (index > 0 && text.charAt(index - 1) === '\\') {
    slashes += 1;
    index -= 1;
  }
  return slashes % 2 === 1;
}

function lineAt(text: string, index: number): number {
  return text.slice(0, index).split('\n').length;
}

function matchingBracket(text: string, open: number): number {
  let depth = 0;
  for (let index = open; index < text.length; index += 1) {
    const char = text.charAt(index);
    if (char === '\\') index += 1;
    else if (char === '[') depth += 1;
    else if (char === ']' && --depth === 0) return index;
    else if (char === '\n' && text.charAt(index + 1) === '\n') return -1;
  }
  return -1;
}

function parseInlineLink(text: string, open: number): string | undefined {
  let index = open + 1;
  while (index < text.length && /\s/.test(text.charAt(index))) index += 1;
  let target: string;
  if (text.charAt(index) === '<') {
    const start = index + 1;
    index = start;
    while (index < text.length && text.charAt(index) !== '>' && text.charAt(index) !== '\n') {
      index += text.charAt(index) === '\\' ? 2 : 1;
    }
    if (text.charAt(index) !== '>') return undefined;
    target = text.slice(start, index);
    index += 1;
  } else {
    const start = index;
    let depth = 0;
    for (; index < text.length; index += 1) {
      const char = text.charAt(index);
      if (char === '\\' && index + 1 < text.length) index += 1;
      else if (char === '(') depth += 1;
      else if (char === ')') {
        if (depth === 0) break;
        depth -= 1;
      } else if (/\s/.test(char)) break;
    }
    if (depth !== 0) return undefined;
    target = text.slice(start, index);
  }
  const tail = /^\s*(?:(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\((?:[^)\\]|\\.)*\))\s*)?\)/;
  return tail.test(text.slice(index)) ? target.replace(/\\(.)/g, '$1') : undefined;
}

export function extractLinks(markdown: string): ExtractedLink[] {
  const content = maskInlineCode(maskBlocks(markdown));
  const links: ExtractedLink[] = [];
  for (let index = 0; index < content.length; index += 1) {
    if (content.charAt(index) !== '[' || isEscaped(content, index)) continue;
    const close = matchingBracket(content, index);
    if (close < 0 || content.charAt(close + 1) !== '(') continue;
    const target = parseInlineLink(content, close + 1);
    if (target === undefined) continue;
    const image = content.charAt(index - 1) === '!' && !isEscaped(content, index - 1);
    links.push({ target, line: lineAt(content, index), kind: image ? 'image' : 'link' });
  }
  for (const [tagPattern, attrPattern, kind] of HTML_TAGS) {
    for (const tag of content.matchAll(tagPattern)) {
      if (tag.index === undefined) continue;
      const attr = attrPattern.exec(tag[0]);
      const target = (attr?.[1] ?? attr?.[2] ?? attr?.[3] ?? '').trim();
      if (target) links.push({ target, line: lineAt(content, tag.index), kind });
    }
  }
  return links.sort((left, right) => left.line - right.line);
}

async function findMarkdown(root: string, directory: string): Promise<string[]> {
  const entries = await readdir(join(root, directory), { withFileTypes: true }).catch(() => []);
  const files: string[] = [];
  for (const entry of entries) {
    const file = `${directory}/${entry.name}`;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) files.push(...(await findMarkdown(root, file)));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) files.push(file);
  }
  return files;
}

export async function discoverMarkdownFiles(root: string): Promise<string[]> {
  const files: string[] = [];
  for (const name of ROOT_DOCS) {
    const info = await stat(join(root, name)).catch(() => undefined);
    if (info?.isFile()) files.push(name);
  }
  for (const directory of DOC_DIRS) files.push(...(await findMarkdown(root, directory)));
  return [...new Set(files)].sort();
}

export async function checkRepository(root: string): Promise<CheckReport> {
  const absoluteRoot = resolve(root);
  const files = await discoverMarkdownFiles(absoluteRoot);
  const anchorsByFile = new Map<string, Set<string>>();
  for (const file of files) {
    const path = resolve(absoluteRoot, file);
    anchorsByFile.set(path, new Set(extractHeadingAnchors(await readFile(path, 'utf8'))));
  }
  const findings: LinkFinding[] = [];
  let links = 0;
  let anchors = 0;
  for (const file of files) {
    const source = resolve(absoluteRoot, file);
    for (const link of extractLinks(await readFile(source, 'utf8'))) {
      const raw = link.target.trim();
      if (!raw || EXTERNAL.test(raw)) continue;
      const hashAt = raw.indexOf('#');
      const beforeHash = hashAt < 0 ? raw : raw.slice(0, hashAt);
      const rawAnchor = hashAt < 0 ? '' : raw.slice(hashAt + 1);
      const queryAt = beforeHash.indexOf('?');
      const rawPath = queryAt < 0 ? beforeHash : beforeHash.slice(0, queryAt);
      let decodedPath = rawPath;
      let decodedAnchor = rawAnchor;
      try {
        decodedPath = decodeURIComponent(rawPath);
        decodedAnchor = decodeURIComponent(rawAnchor);
      } catch {
        // Keep literal values when percent-encoding is malformed.
      }
      links += 1;
      const target = decodedPath.startsWith('/')
        ? resolve(absoluteRoot, decodedPath.slice(1))
        : rawPath
          ? resolve(dirname(source), decodedPath)
          : source;
      const info = await stat(target).catch(() => undefined);
      if (!info) {
        findings.push({
          file,
          line: link.line,
          kind: 'missing-file',
          message: `missing file: ${decodedPath}`,
        });
        continue;
      }
      if (!rawAnchor || info.isDirectory() || (rawPath && !MARKDOWN.test(target))) continue;
      anchors += 1;
      let slugs = anchorsByFile.get(target);
      if (!slugs) {
        slugs = new Set(extractHeadingAnchors(await readFile(target, 'utf8').catch(() => '')));
        anchorsByFile.set(target, slugs);
      }
      if (!slugs.has(decodedAnchor)) {
        const label = relative(absoluteRoot, target).replaceAll('\\', '/') || file;
        findings.push({
          file,
          line: link.line,
          kind: 'missing-anchor',
          message: `missing anchor #${decodedAnchor} in ${label}`,
        });
      }
    }
  }
  return { files: files.length, links, anchors, findings };
}

export function formatReport(report: CheckReport): string {
  const summary = `${report.files} Markdown files, ${report.links} links, ${report.anchors} anchors checked; ${report.findings.length} finding(s).`;
  if (report.findings.length === 0) return `Markdown link check passed: ${summary}`;
  const details = report.findings.map((f) => `${f.file}:${f.line}: ${f.message}`);
  return [...details, `Markdown link check failed: ${summary}`].join('\n');
}

async function main(): Promise<void> {
  const entry = process.argv[1];
  if (!entry || pathToFileURL(resolve(entry)).href !== import.meta.url) return;
  const root = resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '..'));
  try {
    const report = await checkRepository(root);
    const output = formatReport(report);
    if (report.findings.length > 0) {
      console.error(output);
      process.exitCode = 1;
    } else console.log(output);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

await main();
