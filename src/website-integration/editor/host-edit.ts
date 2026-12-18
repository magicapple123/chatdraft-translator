import type { PreparedHostEdit } from './editor-contract';

export const editorHostTimeoutMs = 500;

/** A document owner passes the same leases to all sessions for a host-managed editor. */
export class HostEditLeases {
  private readonly pending = new WeakMap<HTMLElement, symbol>();

  isAvailable(element: HTMLElement): boolean {
    return !this.pending.has(element);
  }

  claim(element: HTMLElement): (() => void) | undefined {
    if (!this.isAvailable(element)) return undefined;
    const claim = Symbol('host edit');
    this.pending.set(element, claim);
    return () => {
      if (this.pending.get(element) === claim) this.pending.delete(element);
    };
  }
}

interface HostEditChecks {
  readonly element: HTMLElement;
  readonly view: Window;
  readonly edit: PreparedHostEdit;
  readonly source: string;
  readonly result: string;
  readText(): string | undefined;
  isCurrent(): boolean;
}

/** Observe one scoped notification and its subsequent host render. */
export class PendingHostEdit {
  private state: 'ready' | 'dispatching' | 'settling' | 'finished' = 'ready';
  /** True when the host canceled the dispatched beforeinput (it owns the edit). */
  hostAccepted = false;
  private received = false;
  private sawRender = false;
  private stableFrames = 0;
  private frame: number | undefined;
  private timer: number | undefined;
  private deadline = 0;
  private resolve: ((accepted: boolean) => void) | undefined;

  readonly settled = new Promise<boolean>((resolve) => {
    this.resolve = resolve;
  });

  constructor(private readonly checks: HostEditChecks) {}

  start(): void {
    const { element, edit, view } = this.checks;
    this.deadline = view.performance.now() + editorHostTimeoutMs;
    this.state = 'dispatching';
    try {
      const accepted = !element.dispatchEvent(edit.event);
      this.hostAccepted = accepted && this.received && edit.event.defaultPrevented;
      if (this.state !== 'dispatching') return;
      if (!accepted || !this.received || !edit.event.defaultPrevented) {
        this.invalidate();
        return;
      }
      this.state = 'settling';
      this.timer = view.setTimeout(() => this.invalidate(), editorHostTimeoutMs);
      this.frame = view.requestAnimationFrame(this.checkFrame);
    } catch {
      this.invalidate();
    }
  }

  observeBeforeInput(event: Event): boolean {
    const { edit, element } = this.checks;
    if (
      this.state !== 'dispatching' ||
      this.received ||
      event !== edit.event ||
      event.target !== element
    ) {
      return false;
    }
    this.received = true;
    return true;
  }

  observeDraftMutation(): void {
    if (this.state !== 'dispatching' && this.state !== 'settling') return;
    const text = this.checks.readText();
    if (text === this.checks.result) {
      this.sawRender = true;
      this.stableFrames = 0;
    } else if (text !== this.checks.source || this.sawRender) {
      this.invalidate();
    }
  }

  invalidate(): void {
    this.finish(false);
  }

  private readonly checkFrame = () => {
    const { edit, view } = this.checks;
    this.frame = undefined;
    try {
      if (!this.checks.isCurrent() || view.performance.now() >= this.deadline) {
        this.invalidate();
        return;
      }
      if (this.state !== 'settling') return;
      this.stableFrames = this.sawRender && edit.hasRendered() ? this.stableFrames + 1 : 0;
      if (this.stableFrames === 2) this.finish(true);
      else this.frame = view.requestAnimationFrame(this.checkFrame);
    } catch {
      this.invalidate();
    }
  };

  private finish(accepted: boolean): void {
    if (this.state === 'finished') return;
    this.state = 'finished';
    const { view } = this.checks;
    if (this.frame !== undefined) view.cancelAnimationFrame(this.frame);
    if (this.timer !== undefined) view.clearTimeout(this.timer);
    this.resolve?.(accepted);
    this.resolve = undefined;
  }
}
