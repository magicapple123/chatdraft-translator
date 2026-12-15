function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error('Missing Instagram DM fixture surface');
  return element;
}

const editor = requireElement<HTMLElement>('#composer');
requireElement<HTMLElement>('[data-pagelet="IGDMessagesList"]');
const send = requireElement<HTMLElement>('#send');

type HostInput = 'accept' | 'ignore' | 'no-render';

let value = 'Draft A 🙂';
let input: HostInput = 'accept';
let revision = 0;
let composing = false;
const events = {
  beforeinput: 0,
  canceled: 0,
  trustedInput: 0,
  untrustedInput: 0,
  sendClicks: 0,
  enter: 0,
  submit: 0,
};

function paint(text: string): void {
  const paragraph = document.createElement('p');
  paragraph.dir = 'auto';
  if (text === '') {
    paragraph.append(document.createElement('br'));
  } else {
    const span = document.createElement('span');
    span.dataset['lexicalText'] = 'true';
    span.textContent = text;
    paragraph.append(span);
  }
  editor.replaceChildren(paragraph);
  if (document.activeElement === editor) {
    const selection = document.getSelection();
    const range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
    selection?.removeAllRanges();
    selection?.addRange(range);
  }
}

function render(): void {
  paint(value);
}

editor.addEventListener('compositionstart', () => {
  composing = true;
});
editor.addEventListener('compositionend', () => {
  composing = false;
});
editor.addEventListener('beforeinput', (event) => {
  if (
    !(event instanceof InputEvent) ||
    event.isTrusted ||
    event.target !== editor ||
    event.inputType !== 'insertReplacementText'
  ) {
    return;
  }
  events.beforeinput += 1;
  const text = event.dataTransfer?.getData('text/plain');
  if (text === undefined || input === 'ignore') return;
  event.preventDefault();
  events.canceled += 1;
  if (input === 'no-render') return;
  const expectedRevision = revision;
  const route = location.pathname;
  setTimeout(() => {
    if (revision !== expectedRevision || location.pathname !== route || composing) return;
    revision += 1;
    value = text;
    render();
  }, 25);
});
editor.addEventListener('input', (event) => {
  if (event.target !== editor) return;
  if (!event.isTrusted) {
    events.untrustedInput += 1;
    return;
  }
  events.trustedInput += 1;
  revision += 1;
  value = editor.innerText.replaceAll('\uFEFF', '');
});
send.addEventListener('click', () => {
  events.sendClicks += 1;
});
document.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Enter') events.enter += 1;
  },
  true,
);
document.addEventListener(
  'submit',
  (event) => {
    events.submit += 1;
    event.preventDefault();
  },
  true,
);

const fixture = {
  seed(text: string) {
    revision += 1;
    value = text;
    render();
  },
  render,
  setInput(mode: HostInput) {
    input = mode;
  },
  state: () => ({
    host: value,
    visible: editor.innerText,
    ...events,
  }),
};

declare global {
  interface Window {
    instagramDmFixture: typeof fixture;
  }
}

window.instagramDmFixture = fixture;
