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

export function setUpCopying(command: HTMLElement): void {
  const button = command.querySelector('button')!;
  const text = command.querySelector('code')!.textContent!.trim().replace(/\s+/g, ' ');
  const words = [...button.childNodes];
  let timer = 0;
  button.addEventListener('click', async () => {
    const isCopied = await copy(text);
    button.replaceChildren(isCopied ? 'Copied' : 'Not copied');
    button.focus({ preventScroll: true });
    clearTimeout(timer);
    timer = setTimeout(() => button.replaceChildren(...words), TOLD_MS);
  });
}
