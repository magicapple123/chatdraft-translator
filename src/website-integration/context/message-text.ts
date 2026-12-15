// Instagram's React tree can place a message article more than 32 levels below html.
const maxAncestors = 64;
const maxBodyNodes = 96;
const maxBodyCodeUnits = 2048;
const excluded =
  '[hidden], [inert], [aria-hidden="true" i], [contenteditable], [role="textbox" i], ' +
  '[role="img" i], script, style, link, template, noscript, input, textarea, select, button, ' +
  'img, picture, svg, math, video, audio, canvas, iframe, object, embed';
const blockDisplay = new Set(['block', 'flow-root', 'list-item', 'flex', 'grid']);

function visibleDisplay(element: Element): string | undefined {
  if (element.matches(excluded) || element.shadowRoot) return undefined;
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  if (
    !style ||
    style.display === 'none' ||
    style.visibility !== 'visible' ||
    style.opacity === '0' ||
    style.contentVisibility === 'hidden' ||
    style.fontSize === '0px'
  ) {
    return undefined;
  }
  return style.display;
}

function hasVisibleAncestors(body: Element): boolean {
  let ancestor: Element | null = body;
  for (let count = 0; ancestor && count < maxAncestors; count++) {
    if (!visibleDisplay(ancestor)) return false;
    ancestor = ancestor.parentElement;
  }
  return ancestor === null;
}

/** Read one proven body, omitting the entire excerpt if its traversal or text exceeds the budget. */
export function readMessageBody(body: Element): string | undefined {
  const view = body.ownerDocument.defaultView;
  if (!view || !hasVisibleAncestors(body)) return undefined;

  let nodes = 0;
  let text = '';

  function append(value: string): boolean {
    if (text.length + value.length > maxBodyCodeUnits) return false;
    text += value;
    return true;
  }

  function separateBlock(): boolean {
    return text.length === 0 || text.endsWith('\n') || append('\n');
  }

  function readChildren(parent: Element, realm: NonNullable<typeof view>): boolean {
    for (let child = parent.firstChild; child !== null; child = child.nextSibling) {
      nodes += 1;
      if (nodes > maxBodyNodes) return false;
      if (child instanceof realm.Text) {
        if (child.length > maxBodyCodeUnits - text.length || !append(child.data)) return false;
      } else if (child instanceof realm.Element) {
        const display = visibleDisplay(child);
        if (!display) continue;
        if (child instanceof realm.HTMLBRElement) {
          if (!append('\n')) return false;
          continue;
        }
        const block = blockDisplay.has(display);
        if (block && !separateBlock()) return false;
        if (!readChildren(child, realm)) return false;
        if (block && !separateBlock()) return false;
      }
    }
    return true;
  }

  if (!readChildren(body, view)) return undefined;
  const excerpt = text.trim();
  return /[^\p{White_Space}\p{Default_Ignorable_Code_Point}]/u.test(excerpt) ? excerpt : undefined;
}
