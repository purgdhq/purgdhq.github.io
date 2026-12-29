import { keepInPlace } from './folds';

/** Each version shows its highlights or all of its changes, and only one shows all. */
export function setUpVersions(versions: HTMLElement[]): void {
  const buttonOf = (version: HTMLElement) => version.querySelector<HTMLElement>('.all-changes')!;
  for (const version of versions) {
    buttonOf(version).addEventListener('click', () => {
      const opens = !version.classList.contains('is-open');
      keepInPlace(buttonOf(version));
      for (const other of versions) {
        const isOpen = opens && other === version;
        other.classList.toggle('is-open', isOpen);
        buttonOf(other).ariaExpanded = String(isOpen);
      }
    });
  }
}
