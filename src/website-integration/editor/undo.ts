import type { DraftTransaction, DraftWriteResult, VerifiedDraftWrite } from './draft-transaction';
import type { EditorSession } from './editor-session';

export class DraftUndo {
  private write: VerifiedDraftWrite | undefined;
  private unsubscribe: (() => void) | undefined;

  constructor(
    private readonly session: EditorSession,
    private readonly transaction: DraftTransaction,
    private readonly canAccess: () => boolean,
  ) {}

  remember(write: VerifiedDraftWrite): void {
    this.clear();
    if (this.canAccess() && this.session.matches(write.applied)) {
      this.write = write;
      this.unsubscribe = this.session.subscribeInvalidation(() => this.clear());
    }
  }

  clear(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.write = undefined;
  }

  async run(): Promise<DraftWriteResult> {
    const write = this.write;
    this.clear();
    if (!write || !this.canAccess() || !this.session.matches(write.applied)) {
      return { kind: 'refused' };
    }
    return this.transaction.restore(write, this.canAccess);
  }
}
