export interface EmojiCompanionView {
  show(anchor: HTMLElement, label: string, tooltip: string): void;
  hide(): void;
  active(): boolean;
  isHostTarget(target: EventTarget | null): boolean;
  dispose(): void;
}

const companionCss = [
  ':host { all: initial; position: fixed; z-index: 2147483646; pointer-events: none; inset: 0 auto auto 0; }',
  'button { pointer-events: auto; display: inline-flex; align-items: center; justify-content: center; inline-size: 28px; block-size: 28px; padding: 0; border: 1px solid #c9d2de; border-radius: 8px; background: #ffffff; color: #171d28; box-shadow: 0 2px 8px #171d2826; font: 15px/1 system-ui, sans-serif; cursor: pointer; box-sizing: border-box; }',
  'button:hover { border-color: #2158ba; background: #e9f0ff; }',
  'button:focus-visible { outline: 2px solid #2158ba; outline-offset: 2px; }',
].join('\n');

const size = 28;
const gap = 6;
const margin = 4;

/** A small non-focus-stealing 😊 button that opens the emoji finder for the focused composer. */
export function createEmojiCompanion(
  document: Document,
  onActivate: () => void,
): EmojiCompanionView {
  const host = document.createElement('div');
  host.setAttribute('data-chatdraft-emoji-companion', '');
  const shadow = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = companionCss;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = '😊';
  button.addEventListener('pointerdown', (event) => {
    if (event.isPrimary && event.button === 0) event.preventDefault();
  });
  button.addEventListener('click', (event) => {
    if (event.isTrusted) onActivate();
  });
  shadow.append(style, button);

  let anchor: HTMLElement | undefined;
  let frame: number | undefined;
  let events: AbortController | undefined;
  let observer: ResizeObserver | undefined;

  function position(): void {
    const view = document.defaultView;
    frame = undefined;
    if (!anchor || !anchor.isConnected || !view) {
      hide();
      return;
    }
    const rect = anchor.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      host.style.display = 'none';
      return;
    }
    host.style.display = '';
    const left = Math.min(Math.max(rect.right - size, margin), view.innerWidth - size - margin);
    const above = rect.top - size - gap;
    const top =
      above >= margin
        ? above
        : Math.min(Math.max(rect.bottom + gap, margin), view.innerHeight - size - margin);
    host.style.left = `${left}px`;
    host.style.top = `${top}px`;
  }

  function schedule(): void {
    if (frame !== undefined) return;
    frame = document.defaultView?.requestAnimationFrame(position);
  }

  function hide(): void {
    events?.abort();
    events = undefined;
    observer?.disconnect();
    observer = undefined;
    if (frame !== undefined) document.defaultView?.cancelAnimationFrame(frame);
    frame = undefined;
    anchor = undefined;
    host.remove();
  }

  return {
    show(next, label, tooltip) {
      if (anchor !== next) {
        events?.abort();
        observer?.disconnect();
        anchor = next;
        events = new AbortController();
        const options = { passive: true, signal: events.signal, capture: true };
        document.defaultView?.addEventListener('scroll', schedule, options);
        document.defaultView?.addEventListener('resize', schedule, {
          passive: true,
          signal: events.signal,
        });
        observer = new ResizeObserver(schedule);
        observer.observe(next);
      }
      button.setAttribute('aria-label', label);
      button.title = tooltip;
      if (host.parentNode !== document.documentElement) document.documentElement.append(host);
      position();
    },
    hide,
    active: () => anchor !== undefined && host.isConnected,
    isHostTarget: (target) => target === host || target === button,
    dispose() {
      hide();
      host.remove();
    },
  };
}
