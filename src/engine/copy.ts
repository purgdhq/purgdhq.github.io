const TOLD_MS = 1800;

/** For pages without https, where browsers have no clipboard. */
function copyBySelecting(text: string): boolean {
  const box = document.createElement('textarea');
  box.value = text;
  box.readOnly = true;
  box.style.cssText = 'position: fixed; inset: 0 auto auto 0; opacity: 0; font-size: 16px';
  document.body.append(box);
  box.select();
  box.setSelectionRange(0, text.length);
  const isCopied = document.execCommand('copy');
  box.remove();
  return isCopied;
}

async function copy(text: string): Promise<boolean> {
  if (!navigator.clipboard) return copyBySelecting(text);
  return navigator.clipboard.writeText(text).then(
    () => true,
    () => copyBySelecting(text),
  );
}

/** Copies `text` on a click, and says for a moment whether it worked. */
function copyOnClick(button: HTMLElement, text: string, tell: (isCopied?: boolean) => void): void {
  let timer = 0;
  button.addEventListener('click', async () => {
    tell(await copy(text));
    button.focus({ preventScroll: true });
    clearTimeout(timer);
    timer = setTimeout(tell, TOLD_MS);
  });
}

/** A button with words, which say for a moment whether it worked. */
export function setUpCopyButton(button: HTMLElement, text: string): void {
  const words = [...button.childNodes];
  copyOnClick(button, text, (isCopied) => {
    if (isCopied === undefined) button.replaceChildren(...words);
    else button.replaceChildren(isCopied ? 'Copied' : 'Not copied');
  });
}

/** A command in a box, with a button beside it. */
export function setUpCopying(command: HTMLElement): void {
  const text = command.querySelector('code')!.textContent!.trim().replace(/\s+/g, ' ');
  setUpCopyButton(command.querySelector('button')!, text);
}

const icon = (paths: string) => `
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const COPY = icon('<path d="M6.5 6.5h9v9h-9zM11.5 6.5v-4h-9v9h4" />');
const DONE = icon('<path d="m3.5 9.5 3.5 3.5 7.5-8" />');
const FAILED = icon('<path d="m4.5 4.5 9 9m0-9-9 9" />');

/** Adds a small button to `place` that copies `text`. */
export function addCopyButton(place: HTMLElement, text: string, name: string): void {
  const button = document.createElement('button');
  button.className = 'copy-icon';
  button.type = 'button';
  const tell = (isCopied?: boolean) => {
    const [picture, label] =
      isCopied === undefined
        ? [COPY, `Copy ${name}`]
        : isCopied
          ? [DONE, 'Copied']
          : [FAILED, 'Not copied'];
    button.innerHTML = picture;
    button.ariaLabel = label;
    button.classList.toggle('is-copied', isCopied === true);
  };
  tell();
  button.ariaLive = 'polite';
  copyOnClick(button, text, tell);
  place.append(button);
}
