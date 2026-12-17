import type {
  EditorTaskChannel,
  EditorTaskRequest,
} from '../website-integration/editor/editor-task';
import type {
  ComposerScope,
  TaskAdmissionMode,
  TaskOutcome,
  TaskProgress,
} from '../translation/task-contract';
import {
  translationAdmissionTimeoutMs,
  translationProtocolVersion as version,
  translationReplySchema,
  translationRequestSchema,
  type TranslationPath,
  type TranslationPort,
  type TranslationRefusal,
} from './translation-wire';

export interface DocumentInvitation {
  readonly invocationId: string;
  readonly taskId: string;
  readonly scope: ComposerScope;
  readonly path: TranslationPath;
  readonly operation?: 'translate' | 'suggest-reply' | 'find-emoji';
  readonly request?: string;
}

type DocumentAdmission =
  | { readonly kind: 'ready'; readonly channel: EditorTaskChannel }
  | {
      readonly kind: 'refused';
      readonly code: TranslationRefusal | 'TRANSLATION_DISCONNECTED';
    };

function sameScope(first: ComposerScope, second: ComposerScope): boolean {
  return (
    first.tabId === second.tabId &&
    first.frameId === second.frameId &&
    first.documentId === second.documentId &&
    first.composerId === second.composerId
  );
}

interface PendingRequest {
  readonly request: EditorTaskRequest;
  readonly finish: (outcome?: TaskOutcome) => void;
  readonly progress: (update: TaskProgress) => void;
}

/** Open a single-use transport for the browser-authorized invitation. */
export function openTranslationDocument(
  port: TranslationPort,
  invitation: DocumentInvitation,
): Promise<DocumentAdmission> {
  return new Promise((admit) => {
    const lifetime = new AbortController();
    const { signal } = lifetime;
    let mode: TaskAdmissionMode | undefined;
    let pending: PendingRequest | undefined;
    let used = false;
    const openTimer = setTimeout(dispose, translationAdmissionTimeoutMs);

    function release(code: TranslationRefusal | 'TRANSLATION_DISCONNECTED'): void {
      clearTimeout(openTimer);
      pending?.finish();
      pending = undefined;
      admit({ kind: 'refused', code });
      lifetime.abort();
    }
    function dispose(
      code: TranslationRefusal | 'TRANSLATION_DISCONNECTED' = 'TRANSLATION_DISCONNECTED',
    ): void {
      if (signal.aborted) return;
      release(code);
      port.disconnect();
    }

    const channel: EditorTaskChannel = {
      signal,
      taskId: invitation.taskId,
      dispose,
      request(request, cancel, progress) {
        if (
          !mode ||
          used ||
          signal.aborted ||
          cancel.aborted ||
          request.identity.taskId !== invitation.taskId ||
          !sameScope(request.identity.scope, invitation.scope)
        ) {
          return Promise.resolve(undefined);
        }
        used = true;
        const operation = invitation.operation ?? request.operation;
        const start = translationRequestSchema.safeParse({
          version,
          kind: 'translation.start',
          path: invitation.path,
          taskId: request.identity.taskId,
          draft: request.draft,
          context: request.context,
          operation,
          ...((operation === 'suggest-reply' || operation === 'find-emoji') && {
            request: invitation.request ?? request.request,
            ...(request.previousSuggestion !== undefined && {
              previousSuggestion: request.previousSuggestion,
            }),
          }),
        });
        if (!start.success) {
          dispose('TRANSLATION_INVALID_MESSAGE');
          return Promise.resolve(undefined);
        }
        return new Promise((resolve) => {
          function onCancel(): void {
            try {
              port.postMessage({
                version,
                kind: 'translation.cancel',
                taskId: request.identity.taskId,
              });
            } catch {
              // Disconnect also cancels any worker-side task that still owns the port.
            }
            dispose();
          }
          pending = {
            request,
            progress,
            finish(outcome) {
              cancel.removeEventListener('abort', onCancel);
              resolve(outcome);
            },
          };
          cancel.addEventListener('abort', onCancel, { once: true });
          try {
            port.postMessage(start.data);
          } catch {
            dispose();
          }
        });
      },
    };

    port.onDisconnect.addListener(() => release('TRANSLATION_DISCONNECTED'));
    port.onMessage.addListener((payload) => {
      if (signal.aborted) return;
      const parsed = translationReplySchema.safeParse(payload);
      if (!parsed.success) return dispose('TRANSLATION_INVALID_MESSAGE');
      const message = parsed.data;
      if (message.kind === 'translation.refused') return dispose(message.code);
      if (message.kind === 'translation.ready') {
        if (mode || message.invocationId !== invitation.invocationId)
          return dispose('TRANSLATION_INVALID_MESSAGE');
        mode = message.mode;
        clearTimeout(openTimer);
        admit({ kind: 'ready', channel });
        return;
      }
      if (!pending || message.taskId !== pending.request.identity.taskId) return;
      const { identity } = pending.request;
      if (message.kind === 'translation.progress') {
        pending.progress({ kind: 'progress', identity, textDelta: message.textDelta });
        return;
      }
      if (message.outcome.kind === 'complete' && message.outcome.mode !== mode) {
        return dispose('TRANSLATION_INVALID_MESSAGE');
      }
      const completed = pending;
      pending = undefined;
      completed.finish({ ...message.outcome, identity });
    });

    try {
      port.postMessage({
        version,
        kind: 'translation.attach',
        invocationId: invitation.invocationId,
      });
    } catch {
      dispose();
    }
  });
}
