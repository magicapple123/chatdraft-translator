/**
 * Minimal in-memory DOM stub for the whatsapp/tiktok/facebook adapter tests.
 *
 * The real DOM is unavailable in the Node vitest environment and this batch adds
 * no DOM dependency. The stub implements only the selector/visibility subset the
 * three adapters rely on (selector parsing lives in the companion parser file).
 * It is a test double, NOT a representation of the real site DOM; real-site
 * verification still requires an account and a browser.
 */

import { collect, matchesSelector } from './whatsapp-tiktok-facebook-selector-parser';

type Listener = () => void;

class StubText {
  readonly nodeType = 3;
  readonly length: number;
  parentNode: StubElement | null = null;
  constructor(readonly data: string) {
    this.length = data.length;
  }
}

export class StubElement {
  readonly tagName: string;
  readonly attrs = new Map<string, string>();
  children: StubElement[] = [];
  parent: StubElement | null = null;
  textContent = '';
  value = '';
  readOnly = false;
  maxLength = -1;
  isConnected = true;
  contentEditable = 'inherit';
  isContentEditable = false;
  readonly ownerDocument: StubDocument;
  private readonly listeners = new Map<string, Set<Listener>>();

  constructor(tag: string, ownerDocument: StubDocument) {
    this.tagName = tag;
    this.ownerDocument = ownerDocument;
  }

  get parentNode(): StubElement | null {
    return this.parent;
  }

  get parentElement(): StubElement | null {
    return this.parent;
  }

  get localName(): string {
    return this.tagName.toLowerCase();
  }

  setSelectionRange(): void {}

  get nodeType(): number {
    return 1;
  }

  get childNodes(): StubElement[] {
    return this.children;
  }

  get firstChild(): StubElement | null {
    return this.children[0] ?? null;
  }

  get nextSibling(): StubElement | null {
    const index = this.parent?.children.indexOf(this) ?? -1;
    return this.parent?.children[index + 1] ?? null;
  }

  getAttribute(name: string): string | null {
    return this.attrs.get(name) ?? null;
  }

  setAttribute(name: string, value: string): void {
    this.attrs.set(name, value);
    if (name === 'contenteditable') {
      this.contentEditable = value;
      this.isContentEditable = value === 'true';
    }
  }

  get classList(): { contains: (className: string) => boolean } {
    return {
      contains: (className) => (this.attrs.get('class') ?? '').split(/\s+/).includes(className),
    };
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
    const walk = (node: StubElement | null): StubElement | null => {
      if (!node) return null;
      if (matchesSelector(node, selector)) return node;
      return walk(node.parent);
    };
    return walk(this);
  }

  matches(selector: string): boolean {
    return matchesSelector(this, selector);
  }

  querySelectorAll(selector: string): StubElement[] {
    return collect(this, selector);
  }

  querySelector(selector: string): StubElement | undefined {
    return this.querySelectorAll(selector)[0];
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
    isCollapsed: true,
    anchorNode: null,
    anchorOffset: 0,
    removeAllRanges() {},
    addRange() {},
    toString: () => '',
  };
}

export class StubDocument {
  URL: string;
  activeElement: StubElement | null = null;
  readonly root: StubElement;
  readonly documentElement: StubElement;
  readonly body: StubElement;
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
    HTMLTextAreaElement: { prototype: Record<string, unknown> };
    HTMLInputElement: { prototype: Record<string, unknown> };
  };

  constructor(url: string) {
    this.URL = url;
    this.root = new StubElement('html', this);
    this.documentElement = this.root;
    this.body = this.root;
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
      HTMLTextAreaElement: { prototype: {} },
      HTMLInputElement: { prototype: {} },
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

let stubDoc: StubDocument;

export function buildDocument(url: string): StubDocument {
  stubDoc = new StubDocument(url);
  return stubDoc;
}

export function el(
  tag: string,
  attrs: Record<string, string> = {},
  children: StubElement[] = [],
): StubElement {
  const element = new StubElement(tag, stubDoc);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  for (const child of children) element.append(child);
  return element;
}

/** Polyfill the DOM globals the shared EditorSession expects in the Node env. */
export function polyfillMutationObserver(): void {
  class StubObserver {
    observe() {}
    disconnect() {}
    takeRecords(): unknown[] {
      return [];
    }
  }
  const globals = globalThis as unknown as Record<string, unknown>;
  globals.MutationObserver = StubObserver;
  globals.Node = {
    ELEMENT_NODE: 1,
    TEXT_NODE: 3,
    CDATA_SECTION_NODE: 4,
    COMMENT_NODE: 8,
    DOCUMENT_NODE: 9,
  };
}
