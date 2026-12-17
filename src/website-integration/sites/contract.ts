import type { ComposerScope } from '../../translation/task-contract';
import type { EditorTaskBinding } from '../editor/editor-task';
import type { HostEditLeases } from '../editor/host-edit';
import type { TextSelection } from '../editor/text-selection';

/** A discovered, still-current dedicated composer surface (editor plus its page anchor). */
export interface SiteSurface {
  readonly editor: HTMLElement;
  isCurrent(): boolean;
  dispose(): void;
}

/** Everything a dedicated site needs to bind its composer for one invocation. */
export interface SiteDraftInvocation {
  readonly editor: HTMLElement;
  readonly scope: ComposerScope;
  readonly leases: HostEditLeases;
  readonly channelSignal: AbortSignal;
  readonly messageLimit: number;
  readonly selection?: TextSelection | undefined;
  isCurrent(): boolean;
  idle(): boolean;
}

/**
 * One dedicated site's adapter: locate the single focused composer and bind it to
 * the shared draft transaction. Both methods must fail closed on ambiguity.
 */
export interface SiteAdapter {
  surface(document: Document): SiteSurface | undefined;
  draft(invocation: SiteDraftInvocation): EditorTaskBinding | undefined;
}