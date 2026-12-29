/** Closes the phone menu once something in it is picked, on a tap elsewhere, and with Escape. */
export function setUpMenu(menu: HTMLDetailsElement): void {
  addEventListener('click', (event) => {
    if (!(event.target as Element).closest('summary')) menu.open = false;
  });
  menu.addEventListener('keydown', ({ key }) => {
    if (key !== 'Escape' || !menu.open) return;
    menu.open = false;
    menu.querySelector('summary')!.focus();
  });
}
