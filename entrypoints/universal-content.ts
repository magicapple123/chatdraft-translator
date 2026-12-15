import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';

import { installUniversalDocument } from '../src/runtime/universal-document';

const installed = Symbol.for('chatdraft.universal.document');

export default defineUnlistedScript(() => {
  if (window !== window.top || Reflect.has(globalThis, installed)) return;
  Reflect.set(globalThis, installed, true);
  installUniversalDocument(document);
});
