import { browser } from 'wxt/browser';

import type { EmojiCandidate, TranslationTaskIdentity } from '../translation/task-contract';
import { openTranslationDocument } from './translation-document';
import {
  translationPortName,
  universalTicketSchema,
  type TranslationPath,
  type UniversalScope,
} from './translation-wire';

export interface EmojiQueryInput {
  readonly scope: UniversalScope;
  readonly composerId: string;
  readonly path: TranslationPath;
  readonly description: string;
}

export type EmojiQueryOutcome =
  | { readonly kind: 'cancelled' }
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'failed'; readonly timeout: boolean }
  | { readonly kind: 'candidates'; readonly candidates: readonly EmojiCandidate[] };

export interface EmojiQuery {
  cancel(): void;
  readonly outcome: Promise<EmojiQueryOutcome>;
}

/** Runs one find-emoji query with its own invitation, transport and cancellation. */
export function runEmojiQuery(input: EmojiQueryInput): EmojiQuery {
  const abort = new AbortController();
  let settle: (outcome: EmojiQueryOutcome) => void = () => {};
  const outcome = new Promise<EmojiQueryOutcome>((resolve) => {
    settle = resolve;
  });
  let channel: { dispose(): void } | undefined;
  let settled = false;
  const finish = (value: EmojiQueryOutcome) => {
    if (settled) return;
    settled = true;
    settle(value);
  };
  const cancel = () => {
    if (abort.signal.aborted) return;
    abort.abort();
    channel?.dispose();
    finish({ kind: 'cancelled' });
  };
  void (async () => {
    const raw: unknown = await browser.runtime
      .sendMessage({
        kind: 'universal.emoji-ticket',
        scope: input.scope,
        composerId: input.composerId,
        path: input.path,
      })
      .catch(() => null);
    const ticket = universalTicketSchema.safeParse(raw);
    if (abort.signal.aborted) return;
    if (!ticket.success) {
      finish({ kind: 'unavailable' });
      return;
    }
    const scope = {
      tabId: input.scope.tabId,
      frameId: 0,
      documentId: input.scope.documentId,
      composerId: input.composerId,
    };
    const admission = await openTranslationDocument(
      browser.runtime.connect({ name: translationPortName }),
      {
        invocationId: ticket.data.invocationId,
        taskId: ticket.data.taskId,
        scope,
        path: input.path,
        operation: 'find-emoji',
        request: input.description,
      },
    );
    if (abort.signal.aborted) {
      if (admission.kind === 'ready') admission.channel.dispose();
      return;
    }
    if (admission.kind !== 'ready') {
      finish({ kind: 'unavailable' });
      return;
    }
    const admitted = admission.channel;
    channel = admitted;
    const identity: TranslationTaskIdentity = { scope, taskId: ticket.data.taskId };
    const result = await admitted.request(
      {
        identity,
        draft: '',
        context: { kind: 'omitted' },
        operation: 'find-emoji',
        request: input.description,
      },
      abort.signal,
      () => {},
    );
    admitted.dispose();
    if (abort.signal.aborted) return;
    if (result?.kind === 'complete' && result.mode === 'emoji-candidates') {
      finish({ kind: 'candidates', candidates: result.candidates });
    } else if (result?.kind === 'failed') {
      finish({ kind: 'failed', timeout: result.code === 'PROVIDER_TIMEOUT' });
    } else if (result?.kind === 'cancelled') {
      finish({ kind: 'cancelled' });
    } else {
      finish({ kind: 'unavailable' });
    }
  })().catch(() => {
    if (!abort.signal.aborted) finish({ kind: 'unavailable' });
  });
  return { cancel, outcome };
}
