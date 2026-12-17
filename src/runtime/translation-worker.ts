import type {
  ComposerScope,
  StartTranslationTask,
  TaskAdmissionMode,
  TaskOutcome,
  TaskProgress,
} from '../translation/task-contract';
import type { TranslationTaskManager } from '../translation/task-manager';
import type { UiLocale } from '../settings/preferences';
import {
  translationAdmissionTimeoutMs,
  translationPortName,
  translationProtocolVersion as version,
  translationRequestSchema,
  type TranslationPath,
  type TranslationPort,
  type TranslationPortSender,
  type TranslationRefusal,
  type TranslationReply,
} from './translation-wire';

export interface TranslationRoute {
  readonly scope: ComposerScope;
  readonly url: string;
  readonly path: TranslationPath;
  readonly operation: 'translate' | 'suggest-reply' | 'find-emoji';
}

type TaskSettings = Omit<
  StartTranslationTask,
  'scope' | 'taskId' | 'draft' | 'context' | 'mode'
> & { readonly mode: TaskAdmissionMode; readonly locale: UiLocale };

interface WorkerAuthority {
  readonly extensionId: string;
  /** Resolve current source access, Provider access, disclosure and trusted task settings. */
  prepare(route: TranslationRoute): Promise<TaskSettings | undefined>;
}

interface Invitation {
  readonly route: TranslationRoute;
  readonly taskId: string;
  readonly expiresAt: number;
}

interface Connection {
  readonly route: TranslationRoute;
  close(): void;
}

const maxInvitations = 64;

function scopeKey({ tabId, frameId, documentId, composerId }: ComposerScope): string {
  return JSON.stringify([tabId, frameId, documentId, composerId]);
}

function authorizedSender(
  sender: TranslationPortSender | undefined,
  extensionId: string,
  route: TranslationRoute,
): boolean {
  const { scope, url } = route;
  return (
    sender?.id === extensionId &&
    sender.documentLifecycle === 'active' &&
    sender.tab?.id === scope.tabId &&
    sender.frameId === scope.frameId &&
    sender.documentId === scope.documentId &&
    sender.url === url &&
    sender.origin === new URL(url).origin
  );
}

export function createTranslationWorker(
  manager: TranslationTaskManager,
  authority: WorkerAuthority,
) {
  const invitations = new Map<string, Invitation>();
  const connections = new Map<string, Connection>();

  function invite(input: TranslationRoute): { invocationId: string; taskId: string } | undefined {
    const url = URL.parse(input.url);
    if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:')) return undefined;
    const now = performance.now();
    const key = scopeKey(input.scope);
    for (const [id, invitation] of invitations) {
      if (invitation.expiresAt <= now || scopeKey(invitation.route.scope) === key) {
        invitations.delete(id);
      }
    }
    if (invitations.size >= maxInvitations) return undefined;
    const route = Object.freeze({ ...input, scope: Object.freeze({ ...input.scope }) });
    const ticket = { invocationId: crypto.randomUUID(), taskId: crypto.randomUUID() };
    invitations.set(ticket.invocationId, {
      route,
      taskId: ticket.taskId,
      expiresAt: now + translationAdmissionTimeoutMs,
    });
    return ticket;
  }

  function invalidate(affected: (route: TranslationRoute) => boolean): void {
    for (const [id, invitation] of invitations) {
      if (affected(invitation.route)) invitations.delete(id);
    }
    for (const connection of connections.values()) {
      if (affected(connection.route)) connection.close();
    }
  }

  function connect(port: TranslationPort): void {
    if (port.name !== translationPortName) return;

    let stage: 'waiting' | 'authorizing' | 'ready' | 'running' | 'settled' | 'closed' = 'waiting';
    let admission: TaskAdmissionMode | undefined;
    let binding: Connection | undefined;
    let key: string | undefined;
    let taskId: string | undefined;
    let admissionTimer = setTimeout(close, translationAdmissionTimeoutMs);

    function release(): void {
      stage = 'closed';
      clearTimeout(admissionTimer);
      if (key && connections.get(key) === binding) connections.delete(key);
      if (binding && taskId) manager.cancel(binding.route.scope, taskId, 'scope-invalidated');
      binding = undefined;
    }
    function close(): void {
      if (stage === 'closed') return;
      release();
      port.disconnect();
    }
    function send(reply: TranslationReply): void {
      if (stage === 'closed') return;
      try {
        port.postMessage(reply);
      } catch {
        close();
      }
    }
    function refuse(code: TranslationRefusal): void {
      send({ version, kind: 'translation.refused', code });
      close();
    }

    async function receive(payload: unknown): Promise<void> {
      if (stage === 'closed') return;
      const parsed = translationRequestSchema.safeParse(payload);
      if (!parsed.success) return refuse('TRANSLATION_INVALID_MESSAGE');
      const message = parsed.data;
      if (message.kind === 'translation.attach' && stage === 'waiting') {
        const invitation = invitations.get(message.invocationId);
        if (
          !invitation ||
          invitation.expiresAt <= performance.now() ||
          !authorizedSender(port.sender, authority.extensionId, invitation.route)
        ) {
          return refuse('TRANSLATION_UNAUTHORIZED');
        }
        invitations.delete(message.invocationId);
        const { route } = invitation;
        key = scopeKey(route.scope);
        connections.get(key)?.close();
        binding = { route, close };
        taskId = invitation.taskId;
        connections.set(key, binding);
        stage = 'authorizing';
        const settings = await authority.prepare(route);
        if (stage !== 'authorizing') return;
        if (!settings) return refuse('TRANSLATION_UNAUTHORIZED');
        admission = settings.mode;
        stage = 'ready';
        return send({
          version,
          kind: 'translation.ready',
          invocationId: message.invocationId,
          mode: admission,
        });
      }

      if (!binding) return refuse('TRANSLATION_INVALID_MESSAGE');
      const { route } = binding;
      if (message.kind === 'translation.cancel' && message.taskId === taskId) {
        if (stage === 'running') {
          stage = 'settled';
          manager.cancel(route.scope, message.taskId);
          send({
            version,
            kind: 'translation.result',
            taskId: message.taskId,
            outcome: { kind: 'cancelled', reason: 'user' },
          });
        }
        return;
      }
      if (
        message.kind !== 'translation.start' ||
        stage !== 'ready' ||
        message.path !== route.path ||
        message.taskId !== taskId ||
        message.operation !== route.operation
      ) {
        return refuse('TRANSLATION_INVALID_MESSAGE');
      }

      clearTimeout(admissionTimer);
      admissionTimer = setTimeout(close, translationAdmissionTimeoutMs);
      stage = 'running';
      const settings = await authority.prepare(route);
      if (stage !== 'running') return;
      if (!settings || settings.mode !== admission) return refuse('TRANSLATION_UNAUTHORIZED');
      clearTimeout(admissionTimer);

      const observer = (progress: TaskProgress): void => {
        if (stage === 'running') {
          send({
            version,
            kind: 'translation.progress',
            taskId: progress.identity.taskId,
            textDelta: progress.textDelta,
          });
        }
      };
      let task: Promise<TaskOutcome>;
      if (message.operation === 'suggest-reply') {
        const { mode } = settings;
        if (
          (mode !== 'suggestion-direct' && mode !== 'suggestion-candidates') ||
          message.request === undefined
        ) {
          return refuse('TRANSLATION_UNAUTHORIZED');
        }
        task = manager.startReplySuggestion(
          {
            ...settings,
            mode,
            operation: 'suggest-reply',
            scope: route.scope,
            taskId: message.taskId,
            request: message.request,
            ...(message.previousSuggestion !== undefined && {
              previousSuggestion: message.previousSuggestion,
            }),
            context: message.context,
          },
          observer,
        );
      } else if (message.operation === 'find-emoji') {
        const { mode, locale, provider, timeoutMs } = settings;
        if (mode !== 'emoji-candidates' || message.request === undefined) {
          return refuse('TRANSLATION_UNAUTHORIZED');
        }
        task = manager.startFindEmoji({
          mode,
          operation: 'find-emoji',
          scope: route.scope,
          taskId: message.taskId,
          request: message.request,
          locale,
          provider,
          timeoutMs,
        });
      } else {
        const { mode } = settings;
        if (mode !== 'instant-replace' && mode !== 'preview-before-replace') {
          return refuse('TRANSLATION_UNAUTHORIZED');
        }
        task = manager.start(
          {
            ...settings,
            mode,
            scope: route.scope,
            taskId: message.taskId,
            draft: message.draft as string,
            context: message.context,
          },
          observer,
        );
      }
      const { identity, ...outcome } = await task;
      if (stage !== 'running') return;
      stage = 'settled';
      send({ version, kind: 'translation.result', taskId: identity.taskId, outcome });
    }

    port.onDisconnect.addListener(release);
    port.onMessage.addListener((payload) => {
      void receive(payload).catch(() => refuse('TRANSLATION_UNAVAILABLE'));
    });
  }

  return { invite, invalidate, connect };
}
