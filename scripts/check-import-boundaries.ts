#!/usr/bin/env node
// Import-boundary audit for src/ and entrypoints/ using the TypeScript AST.
//   translation          no website-integration/runtime/ui/settings/i18n/entrypoints
//                        or React/WXT browser packages
//   website-integration  no runtime/ui/settings/providers/entrypoints; translation
//                        only as type-only context-types.ts/task-contract.ts; no
//                        chrome.storage, browser.storage or apiKey reference
//   ui                   no website-integration/providers/entrypoints; runtime only
//                        via settings-protocol.ts, settings-client.ts,
//                        shortcut-assignments.ts or site-access.ts
//   settings, i18n       no runtime/ui/website-integration/entrypoints
//   any src file         no node: built-in import
//
// UI allowlist exception: SiteAccess.tsx calls requestSiteGrant from
// runtime/site-access.ts because browser.permissions.request must run directly from
// the user's Options click. The TDD names it the sole per-site permission boundary;
// it holds no storage, credential, network or worker access.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import ts from 'typescript';
export type BoundaryRule =
  'unresolved' | 'cycle' | 'layer' | 'type-only' | 'trust' | 'node-builtin';
export type BoundaryFinding = { rule: BoundaryRule; file: string; line: number; message: string };
export type BoundaryReport = {
  files: readonly string[];
  findings: readonly BoundaryFinding[];
  ok: boolean;
};
type Edge = { to: string; line: number };
type Graph = ReadonlyMap<string, readonly Edge[]>;
type ImportRecord = { specifier: string | null; line: number; typeOnly: boolean };
type Resolution = 'skip' | 'unresolved' | { file: string };
type Violation = { rule: BoundaryRule; message: string };
const setOf = (names: string): Set<string> => new Set(names.split(' '));
const UI_RUNTIME = setOf(
  'src/runtime/settings-protocol.ts src/runtime/settings-client.ts src/runtime/shortcut-assignments.ts src/runtime/site-access.ts',
);
const TRANSLATION_CONTRACTS = setOf(
  'src/translation/context-types.ts src/translation/task-contract.ts',
);
const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.mjs', '.cjs', '.json'];
const TRANSLATION_DENY = setOf(
  'website-integration runtime ui settings i18n entrypoints providers',
);
const WEBSITE_DENY = setOf('runtime ui settings entrypoints providers');
const SETTINGS_DENY = setOf('runtime ui website-integration entrypoints');
const LAYERS = setOf('translation website-integration ui settings i18n runtime providers');
const DOM_PACKAGES = ['react', 'react-dom', 'wxt'];
const API_KEY = /api[-_]?keys?/iu;
const lineOf = (source: ts.SourceFile, node: ts.Node): number =>
  source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
const violation = (rule: BoundaryRule, message: string): Violation => ({ rule, message });
const isFile = (path: string): boolean =>
  statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;
function layerOf(file: string): string {
  if (file.startsWith('entrypoints/')) return 'entrypoints';
  const dir = file.split('/')[1] ?? '';
  return file.startsWith('src/') && LAYERS.has(dir) ? dir : 'other';
}
const isDomPackage = (specifier: string): boolean =>
  DOM_PACKAGES.some((name) => specifier === name || specifier.startsWith(`${name}/`));
function walkSources(root: string): string[] {
  const files: string[] = [];
  const visit = (directory: string): void => {
    const absolute = join(root, directory);
    if (statSync(absolute, { throwIfNoEntry: false })?.isDirectory() !== true) return;
    for (const entry of readdirSync(absolute, { withFileTypes: true })) {
      const path = `${directory}/${entry.name}`;
      if (entry.isDirectory()) visit(path);
      else if (entry.isFile() && /\.tsx?$/u.test(entry.name)) files.push(path);
    }
  };
  for (const directory of ['src', 'entrypoints']) visit(directory);
  return files.sort();
}
const typeOnlyNames = (names: readonly { readonly isTypeOnly: boolean }[]): boolean =>
  names.length > 0 && names.every((name) => name.isTypeOnly);
function parseImports(source: ts.SourceFile): ImportRecord[] {
  const records: ImportRecord[] = [];
  const add = (node: ts.Node, specifier: string, typeOnly: boolean): void => {
    records.push({ specifier, line: lineOf(source, node), typeOnly });
  };
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteralLike(node.moduleSpecifier)) {
      const clause = node.importClause;
      const named =
        clause?.namedBindings !== undefined && ts.isNamedImports(clause.namedBindings)
          ? clause.namedBindings.elements
          : [];
      const typeOnly =
        clause?.isTypeOnly === true || (clause?.name === undefined && typeOnlyNames(named));
      add(node.moduleSpecifier, node.moduleSpecifier.text, typeOnly);
    } else if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier !== undefined &&
      ts.isStringLiteralLike(node.moduleSpecifier)
    ) {
      const clause = node.exportClause;
      const typeOnly =
        node.isTypeOnly ||
        (clause !== undefined && ts.isNamedExports(clause) && typeOnlyNames(clause.elements));
      add(node.moduleSpecifier, node.moduleSpecifier.text, typeOnly);
    } else if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node.moduleReference) &&
      ts.isStringLiteralLike(node.moduleReference.expression)
    ) {
      add(node.moduleReference.expression, node.moduleReference.expression.text, node.isTypeOnly);
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const argument = node.arguments[0];
      if (argument !== undefined && ts.isStringLiteralLike(argument)) {
        add(argument, argument.text, false);
      } else {
        records.push({ specifier: null, line: lineOf(source, node), typeOnly: false });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return records;
}
function resolveImport(root: string, fromFile: string, specifier: string): Resolution {
  const clean = specifier.split(/[?#]/u)[0] ?? specifier;
  const extension = extname(clean).toLowerCase();
  if (extension !== '' && !SOURCE_EXTENSIONS.includes(extension)) return 'skip';
  let base: string | null = null;
  if (clean.startsWith('./') || clean.startsWith('../'))
    base = resolve(root, dirname(fromFile), clean);
  else {
    for (const alias of ['@/', '@@/', '~/', '~~/']) {
      if (clean.startsWith(alias)) base = join(root, clean.slice(alias.length));
    }
  }
  if (base === null) return 'skip';
  const candidates = [
    base,
    ...SOURCE_EXTENSIONS.map((item) => base + item),
    ...SOURCE_EXTENSIONS.map((item) => join(base, `index${item}`)),
  ];
  for (const candidate of candidates) {
    if (isFile(candidate)) return { file: relative(root, candidate).replaceAll('\\', '/') };
  }
  return 'unresolved';
}
function storageReference(node: ts.Node): string | null {
  if (!ts.isPropertyAccessExpression(node) || node.name.text !== 'storage') return null;
  const base = node.expression;
  const name = ts.isIdentifier(base)
    ? base.text
    : ts.isPropertyAccessExpression(base)
      ? base.name.text
      : '';
  return name === 'chrome' || name === 'browser' ? `${name}.storage` : null;
}
function scanTrustBoundary(source: ts.SourceFile, file: string, out: BoundaryFinding[]): void {
  const add = (node: ts.Node, detail: string): void => {
    const line = lineOf(source, node);
    out.push({ rule: 'trust', file, line, message: `Trust boundary: ${detail} is forbidden.` });
  };
  const visit = (node: ts.Node): void => {
    const storage = storageReference(node);
    if (storage !== null) add(node, storage);
    else if ((ts.isIdentifier(node) || ts.isStringLiteralLike(node)) && API_KEY.test(node.text)) {
      add(node, `"${node.text}"`);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}
function boundaryViolation(file: string, target: string, typeOnly: boolean): Violation | null {
  const from = layerOf(file);
  const to = layerOf(target);
  const denied =
    (from === 'translation' && TRANSLATION_DENY.has(to)) ||
    (from === 'website-integration' && WEBSITE_DENY.has(to)) ||
    ((from === 'settings' || from === 'i18n') && SETTINGS_DENY.has(to)) ||
    (from === 'ui' &&
      (to === 'website-integration' ||
        to === 'entrypoints' ||
        to === 'providers' ||
        (to === 'runtime' && !UI_RUNTIME.has(target))));
  if (denied) return violation('layer', `${from} may not import ${to} module "${target}".`);
  if (from === 'website-integration' && to === 'translation') {
    if (!TRANSLATION_CONTRACTS.has(target)) {
      return violation(
        'layer',
        `website-integration may import translation only through type-only context-types.ts or task-contract.ts, not "${target}".`,
      );
    }
    if (!typeOnly) {
      return violation(
        'type-only',
        `website-integration must type-import "${target}" with import type or type-only specifiers.`,
      );
    }
  }
  return null;
}
function cycleFindings(files: readonly string[], graph: Graph): BoundaryFinding[] {
  const state = new Map<string, 1 | 2>();
  const stack: string[] = [];
  const out: BoundaryFinding[] = [];
  const visit = (file: string): void => {
    state.set(file, 1);
    stack.push(file);
    for (const edge of graph.get(file) ?? []) {
      if (state.get(edge.to) === 1) {
        const chain = [...stack.slice(stack.indexOf(edge.to)), edge.to];
        out.push({
          rule: 'cycle',
          file,
          line: edge.line,
          message: `Import cycle: ${chain.join(' -> ')}`,
        });
      } else if (state.get(edge.to) === undefined) {
        visit(edge.to);
      }
    }
    stack.pop();
    state.set(file, 2);
  };
  for (const file of files) if (state.get(file) === undefined) visit(file);
  return out;
}
export function auditImportBoundaries(rootInput: string): BoundaryReport {
  const root = resolve(rootInput);
  if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`Repository root is not a directory: ${root}`);
  }
  const files = walkSources(root);
  const graph = new Map<string, Edge[]>();
  for (const file of files) graph.set(file, []);
  const findings: BoundaryFinding[] = [];
  for (const file of files) {
    const text = readFileSync(join(root, file), 'utf8');
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const from = layerOf(file);
    const add = (rule: BoundaryRule, line: number, message: string): void => {
      findings.push({ rule, file, line, message });
    };
    if (from === 'website-integration') scanTrustBoundary(source, file, findings);
    for (const record of parseImports(source)) {
      const specifier = record.specifier;
      if (specifier === null) {
        add('unresolved', record.line, 'Dynamic import() must use a string literal.');
        continue;
      }
      if (file.startsWith('src/') && specifier.startsWith('node:')) {
        add('node-builtin', record.line, `Node built-in "${specifier}" is not allowed in src/.`);
      }
      if (from === 'translation' && isDomPackage(specifier)) {
        add('layer', record.line, `DOM-free translation cannot import "${specifier}".`);
      }
      const resolution = resolveImport(root, file, specifier);
      if (resolution === 'skip') continue;
      if (resolution === 'unresolved') {
        add('unresolved', record.line, `Cannot resolve internal import "${specifier}".`);
        continue;
      }
      const target = resolution.file;
      if (graph.has(target)) graph.get(file)?.push({ to: target, line: record.line });
      const issue = boundaryViolation(file, target, record.typeOnly);
      if (issue !== null) add(issue.rule, record.line, issue.message);
    }
  }
  findings.push(...cycleFindings(files, graph));
  findings.sort((left, right) => left.file.localeCompare(right.file) || left.line - right.line);
  return { files, findings, ok: findings.length === 0 };
}
function runCli(args: readonly string[]): number {
  let report: BoundaryReport;
  try {
    report = auditImportBoundaries(args[0] ?? process.cwd());
  } catch (error) {
    console.error(
      `Import boundary check could not run: ${error instanceof Error ? error.message : String(error)}`,
    );
    return 1;
  }
  for (const item of report.findings) {
    console.error(`${item.file}:${item.line} [${item.rule}] ${item.message}`);
  }
  if (report.ok) console.log(`Import boundary check passed (${report.files.length} files).`);
  else
    console.error(
      `Import boundary check failed: ${report.findings.length} findings in ${report.files.length} files.`,
    );
  return report.ok ? 0 : 1;
}
if (import.meta.main) process.exitCode = runCli(process.argv.slice(2));
