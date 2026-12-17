/**
 * Selector parsing/matching subset shared by the whatsapp/tiktok/facebook DOM
 * stub. It understands tag, id, class and attribute selectors (including the
 * `*=`, `^=`, `$=` substring operators) used by the three adapter configs.
 *
 * Test double only; it is NOT a representation of the real site DOM. Real-site
 * verification still requires an account and a browser.
 */

import type { StubElement } from './whatsapp-tiktok-facebook-dom-stub';

interface SelPart {
  tag?: string;
  id?: string;
  classes: string[];
  attrs: Array<[string, string | null]>;
}

function splitTokens(selector: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let inQuote = false;
  for (const ch of selector.trim()) {
    if (ch === '"') {
      inQuote = !inQuote;
      current += ch;
      continue;
    }
    if (/\s/.test(ch) && !inQuote) {
      if (current) tokens.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  if (current) tokens.push(current);
  return tokens;
}

function parseSelector(selector: string): SelPart[] {
  return splitTokens(selector).map((token) => {
    const part: SelPart = { classes: [], attrs: [] };
    const attrRe = /\[([^\]=*$|~]+)(?:([*^$|~])?=("([^"]*)")?)?\]/g;
    let match: RegExpExecArray | null;
    let rest = token;
    while ((match = attrRe.exec(token))) {
      rest = rest.replace(match[0], '');
      const attrName = match[1];
      if (attrName) part.attrs.push([attrName, match[4] ?? null]);
    }
    const idMatch = rest.match(/#([\w-]+)/);
    if (idMatch?.[1]) {
      part.id = idMatch[1];
      rest = rest.replace(idMatch[0], '');
    }
    const classRe = /\.([\w-]+)/g;
    let classMatch: RegExpExecArray | null;
    while ((classMatch = classRe.exec(rest))) {
      const className = classMatch[1];
      if (className) part.classes.push(className);
    }
    const tagMatch = rest.match(/^[a-zA-Z][\w-]*/);
    if (tagMatch) part.tag = tagMatch[0];
    return part;
  });
}

function matchesPart(el: StubElement, part: SelPart): boolean {
  if (!part.tag && !part.id && part.classes.length === 0 && part.attrs.length === 0) return false;
  if (part.tag && el.tagName.toLowerCase() !== part.tag) return false;
  if (part.id && el.attrs.get('id') !== part.id) return false;
  for (const className of part.classes) {
    if (!(el.attrs.get('class') ?? '').split(/\s+/).includes(className)) return false;
  }
  for (const [name, value] of part.attrs) {
    if (!el.attrs.has(name)) return false;
    if (value !== null && !(el.attrs.get(name) ?? '').includes(value)) return false;
  }
  return true;
}

function matchesCompound(el: StubElement, compound: string): boolean {
  const parts = parseSelector(compound);
  if (parts.length === 0) return false;
  let node: StubElement | null = el;
  for (let index = parts.length - 1; index >= 0; index -= 1) {
    const part = parts[index];
    if (!node || !part || !matchesPart(node, part)) return false;
    node = node.parent;
  }
  return true;
}

export function matchesSelector(el: StubElement, selector: string): boolean {
  return selector
    .split(',')
    .some((compound) => compound.trim() !== '' && matchesCompound(el, compound));
}

export function collect(root: StubElement, selector: string): StubElement[] {
  const out: StubElement[] = [];
  const walk = (node: StubElement): void => {
    for (const child of node.children) {
      if (matchesSelector(child, selector)) out.push(child);
      walk(child);
    }
  };
  walk(root);
  return out;
}
