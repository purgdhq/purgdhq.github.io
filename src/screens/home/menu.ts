/** Closes the phone menu once something in it is picked, or on a tap elsewhere. */
export function setUpMenu(menu: HTMLDetailsElement): void {
  addEventListener('click', (event) => {
    if (!(event.target as Element).closest('summary')) menu.open = false;
  });
}
