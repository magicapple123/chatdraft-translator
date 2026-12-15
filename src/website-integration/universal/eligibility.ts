import { editorAllowsEditing, editorHasFocus } from '../editor/editor-contract';
import { isSupportedTextInput } from '../editor/text-input';

type EligibleEditor =
  | { readonly kind: 'input'; readonly element: HTMLInputElement }
  | { readonly kind: 'textarea'; readonly element: HTMLTextAreaElement }
  | { readonly kind: 'plaintext'; readonly element: HTMLElement };

const sensitiveAutocomplete =
  /^(?:username|current-password|new-password|one-time-code|webauthn|cc-.+|transaction-.+)$/iu;
const sensitiveWords =
  /\b(?:passwords?|passwd|pwd|passcodes?|passphrases?|one time|verification code|security code|security answer|otp|mfa|2fa|totp|login|log in|sign in|signin|authenticate|authentication|credentials?|pin|cvv|cvc|cc number|card number|credit card|debit card|payment|cardholder|bank account|routing number|iban|api key|private key|access token|recovery code|ssn|social security|passport)\b/u;
const sensitiveChinese = /密码|口令|验证码|银行卡|信用卡|安全码|身份证|护照/u;
const sensitivePath =
  /(?:^|\/)(?:login|log-in|signin|sign-in|auth|authenticate|oauth2?|mfa|password-reset|reset-password|checkout|payment|payments|billing)(?:\/|$)/iu;
const privacyMarker = '[data-private], [data-sensitive], [data-secret], [aria-hidden="true" i]';

function pathIsSensitive(url: URL): boolean {
  // Ignore query parameters and fragments.
  try {
    return sensitivePath.test(decodeURIComponent(url.pathname));
  } catch {
    return true;
  }
}

export function isRegularEditorDocument(document: Document): boolean {
  if (!document.defaultView || document.defaultView.origin === 'null') return false;
  const url = new URL(document.URL);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  const host = url.hostname.replace(/\.$/u, '');
  return (
    host !== 'chromewebstore.google.com' &&
    !(host === 'chrome.google.com' && /^\/webstore(?:\/|$)/iu.test(url.pathname)) &&
    !(host === 'microsoftedge.microsoft.com' && /^\/addons(?:\/|$)/iu.test(url.pathname)) &&
    !pathIsSensitive(url)
  );
}

function textIsSensitive(value: string): boolean {
  const words = value
    .replace(/([A-Z])([A-Z][a-z])/gu, '$1 $2')
    .replace(/([a-z0-9])([A-Z])/gu, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, ' ');
  return sensitiveWords.test(words) || sensitiveChinese.test(value);
}

function carriesSensitiveMetadata(element: HTMLElement, attributes: readonly string[]): boolean {
  const autocomplete = element.getAttribute('autocomplete') ?? '';
  return (
    element.closest(privacyMarker) !== null ||
    autocomplete.split(/\s+/u).some((token) => sensitiveAutocomplete.test(token)) ||
    attributes.some((name) => textIsSensitive(element.getAttribute(name) ?? ''))
  );
}

function formIsSensitive(form: HTMLFormElement | null): boolean {
  if (!form) return false;
  if (
    carriesSensitiveMetadata(form, ['id', 'name', 'aria-label', 'title']) ||
    form.querySelector('input[type="password" i]') !== null
  ) {
    return true;
  }
  const action = form.getAttribute('action');
  if (!action) return false;
  try {
    return pathIsSensitive(new URL(action, form.ownerDocument.baseURI));
  } catch {
    return true;
  }
}

/** Inspect only the bound element and its owning form before creating any value reader. */
export function eligibleFocusedEditor(
  target: HTMLElement,
  document: Document,
): EligibleEditor | undefined {
  const view = document.defaultView;
  if (
    !view ||
    target.ownerDocument !== document ||
    target.getRootNode() !== document ||
    !editorHasFocus(target) ||
    !editorAllowsEditing(target) ||
    !target.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
    carriesSensitiveMetadata(target, ['id', 'name', 'aria-label', 'placeholder', 'title'])
  ) {
    return undefined;
  }
  const style = view.getComputedStyle(target);
  const textSecurity = style.getPropertyValue('-webkit-text-security');
  if (textSecurity && textSecurity !== 'none') return undefined;

  if (target instanceof view.HTMLInputElement || target instanceof view.HTMLTextAreaElement) {
    if (target.readOnly || target.matches(':disabled') || formIsSensitive(target.form)) {
      return undefined;
    }
    if (target instanceof view.HTMLTextAreaElement) return { kind: 'textarea', element: target };
    if (isSupportedTextInput(target)) return { kind: 'input', element: target };
    return undefined;
  }
  if (
    target.contentEditable === 'plaintext-only' &&
    target.isContentEditable &&
    !target.parentElement?.isContentEditable &&
    style.whiteSpace === 'pre-wrap' &&
    !formIsSensitive(target.closest('form'))
  ) {
    return { kind: 'plaintext', element: target };
  }
  return undefined;
}
