/** Minimal in-memory DOM stub for Telegram/X adapter tests (no DOM dependency in this batch). */

interface SelPart {
  tag?: string;
  id?: string;
  classes: string[];
  attrs: Array<[string, string | null]>;
}

function parseSelector(selector: string): SelPart[] {
  return selector
    .trim()
    .split(/\s+/)
    .map((token) => {
      const part: SelPart = { classes: [], attrs: [] };
      const attrRe = /\[([^\]=]+)(?:="([^"]*)")?\]/g;
      let match: RegExpExecArray | null;
      let rest = token;
      while ((match = attrRe.exec(token))) {
        rest = rest.replace(match[0], '');
        const attrName = match[1];
        if (attrName) part.attrs.push([attrName, match[2] ?? null]);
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
  if (part.tag && el.tagName.toLowerCase() !== part.tag) return false;
  if (part.id && el.attrs.get('id') !== part.id) return false;
  for (const className of part.classes) {
    if (!(el.attrs.get('class') ?? '').split(/\s+/).includes(className)) return false;
  }
  for (const [name, value] of part.attrs) {
    if (!el.attrs.has(name)) return false;
    if (value !== null && el.attrs.get(name) !== value) return false;
  }
  return true;
}

function matchesGroup(el: StubElement, group: string): boolean {
  const parts = parseSelector(group);
  if (parts.length === 0) return false;
  let node: StubElement | null = el;
  for (let index = parts.length - 1; index >= 0; index -= 1) {
    const part = parts[index];
    if (!node || !part || !matchesPart(node, part)) return false;
    node = node.parent;
  }
  return true;
}

function matchesSelector(el: StubElement, selector: string): boolean {
  return selector.split(',').some((group) => matchesGroup(el, group.trim()));
}

function closestFrom(start: StubElement, selector: string): StubElement | null {
  let node: StubElement | null = start;
  while (node) {
    if (matchesSelector(node, selector)) return node;
    node = node.parent;
  }
  return null;
}

function collect(root: StubElement, selector: string): StubElement[] {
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

type Listener = () => void;

class StubText {
  readonly nodeType = 3;
  data = '';
  nextSibling: StubText | null = null;
}

export class StubElement {
  readonly tagName: string;
  readonly attrs = new Map<string, string>();
  children: StubElement[] = [];
  parent: StubElement | null = null;
  textContent = '';
  isConnected = true;
  contentEditable = 'inherit';
  isContentEditable = false;
  shadowRoot: unknown = undefined;
  readonly ownerDocument: StubDocument;
  private readonly listeners = new Map<string, Set<Listener>>();
  private textNode: StubText | null = null;

  constructor(tag: string, ownerDocument: StubDocument) {
    this.tagName = tag;
    this.ownerDocument = ownerDocument;
  }

  get firstChild(): StubElement | StubText | null {
    if (this.children.length > 0) return this.children[0] ?? null;
    if (this.textContent) {
      if (!this.textNode) {
        this.textNode = new StubText();
        this.textNode.data = this.textContent;
      }
      return this.textNode;
    }
    return null;
  }

  get nextSibling(): StubElement | StubText | null {
    return null;
  }

  getAttribute(name: string): string | null {
    return this.attrs.get(name) ?? null;
  }

  setAttribute(name: string, value: string): void {
    this.attrs.set(name, value);
  }

  get classList(): { contains: (className: string) => boolean } {
    return {
      contains: (className: string) =>
        (this.attrs.get('class') ?? '').split(/\s+/).includes(className),
    };
  }

  get childNodes(): StubElement[] {
    return this.children;
  }

  get parentElement(): StubElement | null {
    return this.parent;
  }

  getRootNode(): StubDocument {
    return this.ownerDocument;
  }

  getClientRects(): Array<Record<string, never>> {
    return this.isConnected ? [{}] : [];
  }

  contains(other: StubElement): boolean {
    let node: StubElement | null = other;
    while (node) {
      if (node === this) return true;
      node = node.parent;
    }
    return false;
  }

  closest(selector: string): StubElement | null {
    return closestFrom(this, selector);
  }

  matches(selector: string): boolean {
    return matchesSelector(this, selector);
  }

  querySelectorAll(selector: string): StubElement[] {
    return collect(this, selector);
  }

  addEventListener(type: string, listener: Listener): void {
    const set = this.listeners.get(type) ?? new Set<Listener>();
    set.add(listener);
    this.listeners.set(type, set);
  }

  dispatchEvent(type: string): void {
    this.listeners.get(type)?.forEach((listener) => listener());
  }

  append(child: StubElement): void {
    child.parent = this;
    this.children.push(child);
  }
}

function emptySelection() {
  return {
    rangeCount: 0,
    removeAllRanges() {},
    addRange() {},
    toString: () => '',
  };
}

export class StubDocument {
  URL: string;
  activeElement: StubElement | null = null;
  readonly root: StubElement;
  readonly selection = emptySelection();
  readonly defaultView: {
    top: unknown;
    Text: typeof StubText;
    Element: typeof StubElement;
    HTMLBRElement: unknown;
    navigation: { addEventListener: () => void };
    addEventListener: () => void;
    getComputedStyle: () => { visibility: string; display: string };
    getSelection: typeof emptySelection;
    crypto: { randomUUID: () => string };
    requestAnimationFrame: (callback: () => void) => number;
  };

  constructor(url: string) {
    this.URL = url;
    this.root = new StubElement('html', this);
    const view: StubDocument['defaultView'] = {
      top: this,
      Text: StubText,
      Element: StubElement,
      HTMLBRElement: {},
      navigation: { addEventListener() {} },
      addEventListener() {},
      getComputedStyle: () => ({ visibility: 'visible', display: 'block' }),
      getSelection: () => this.selection,
      crypto: { randomUUID: () => 'stub-visit-id' },
      requestAnimationFrame: (callback) => {
        queueMicrotask(callback);
        return 0;
      },
    };
    view.top = view;
    this.defaultView = view;
  }

  querySelectorAll(selector: string): StubElement[] {
    return collect(this.root, selector);
  }

  getSelection(): ReturnType<typeof emptySelection> {
    return this.selection;
  }

  hasFocus(): boolean {
    return true;
  }

  addEventListener() {}
}

export function el(
  tag: string,
  attrs: Record<string, string> = {},
  children: StubElement[] = [],
): StubElement {
  const element = new StubElement(tag, stubDoc);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  element.contentEditable = element.getAttribute('contenteditable') ?? 'inherit';
  element.isContentEditable = element.contentEditable === 'true';
  for (const child of children) element.append(child);
  return element;
}

let stubDoc: StubDocument;

export function buildDocument(url: string): StubDocument {
  stubDoc = new StubDocument(url);
  return stubDoc;
}

/** Polyfill the observer the real EditorSession expects in the Node env. */
export function polyfillMutationObserver(): void {
  class StubObserver {
    observe() {}
    disconnect() {}
    takeRecords(): unknown[] {
      return [];
    }
  }
  (globalThis as unknown as { MutationObserver: unknown }).MutationObserver = StubObserver;
}
