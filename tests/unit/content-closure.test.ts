import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const sourceEntries = ['entrypoints/universal-content.ts'];

function walk(directory: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(path));
    else if (entry.isFile() && /\.tsx?$/u.test(entry.name)) {
      files.push(path.replaceAll('\\', '/').slice(root.length + 1));
    }
  }
  return files;
}

function internalSpecifiers(relative: string): string[] {
  const source = readFileSync(join(root, relative), 'utf8');
  const file = ts.createSourceFile(relative, source, ts.ScriptTarget.Latest, true);
  const specifiers: string[] = [];
  const visit = (node: ts.Node): void => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier !== undefined &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.push(node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] !== undefined &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      specifiers.push(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return specifiers.filter((specifier) => specifier.startsWith('.') || specifier.startsWith('@/'));
}

function resolveInternal(from: string, specifier: string): string | undefined {
  const base = specifier.startsWith('@/')
    ? specifier.slice(2)
    : posix.normalize(posix.join(posix.dirname(from), specifier));
  for (const suffix of ['', '.ts', '.tsx', '/index.ts']) {
    const candidate = base + suffix;
    if (existsSync(join(root, candidate))) return candidate;
  }
  return undefined;
}

function contentClosure(): string[] {
  const files = [...walk(join(root, 'src')), ...walk(join(root, 'entrypoints'))];
  const graph = new Map<string, string[]>();
  for (const file of files) {
    graph.set(
      file,
      internalSpecifiers(file)
        .map((specifier) => resolveInternal(file, specifier))
        .filter((target): target is string => target !== undefined),
    );
  }
  const seen = new Set<string>();
  const pending = [...sourceEntries];
  while (pending.length > 0) {
    const file = pending.pop();
    if (file === undefined || seen.has(file)) continue;
    seen.add(file);
    pending.push(...(graph.get(file) ?? []));
  }
  return [...seen].sort();
}

describe('content-script closure', () => {
  it('keeps the universal content entry free of credential, storage and network modules', () => {
    const closure = contentClosure();
    expect(closure).toContain('entrypoints/universal-content.ts');
    expect(closure).toContain('src/runtime/universal-document.ts');
    expect(closure.length).toBeGreaterThan(40);
    const forbidden = [
      'src/runtime/trusted-storage.ts',
      'src/runtime/settings-worker.ts',
      'src/runtime/settings-client.ts',
      'src/runtime/provider-access.ts',
      'src/runtime/provider-test-service.ts',
      'src/runtime/universal-invocation.ts',
      'src/runtime/translation-worker.ts',
      'src/settings/settings-store.ts',
    ];
    expect(closure.filter((file) => forbidden.includes(file))).toEqual([]);
    expect(closure.filter((file) => file.startsWith('src/translation/openai/'))).toEqual([]);
    for (const file of closure) {
      const source = readFileSync(join(root, file), 'utf8');
      expect(source, file).not.toMatch(/chrome\.storage|browser\.storage/u);
      expect(source, file).not.toMatch(/\bfetch\s*\(/u);
      expect(source, file).not.toMatch(/from ['"]node:/u);
    }
  });
});
