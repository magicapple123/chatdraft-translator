import { isInstagramCommentsUrl } from '../../dedicated-sites';
import type { SiteAdapter } from '../sites/contract';
import { readCommentSelection } from './comment-access';
import { bindInstagramCommentDraft } from './comment-draft';
import { bindInstagramComment } from './comment-surface';
import { bindInstagramDraft } from './dm-draft';
import { bindInstagramDirect } from './dm-surface';

function commentRoute(document: Document): boolean {
  return isInstagramCommentsUrl(document.URL);
}

export const instagramSite: SiteAdapter = {
  surface(document) {
    if (commentRoute(document)) return bindInstagramComment(document);
    return bindInstagramDirect(document);
  },
  draft(invocation) {
    const document = invocation.editor.ownerDocument;
    if (commentRoute(document)) return bindInstagramCommentDraft(invocation);
    return bindInstagramDraft(invocation);
  },
  selection(editor) {
    return commentRoute(editor.ownerDocument) ? readCommentSelection(editor) : undefined;
  },
};
