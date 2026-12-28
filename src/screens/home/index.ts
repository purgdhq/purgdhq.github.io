import type { Picture } from '../../engine/stage';
import { Drive } from './drive';
import { setUpMenu } from './menu';

export function createHome(screen: HTMLElement): Picture[] {
  const drive = new Drive(screen.querySelector('canvas')!);
  const findOut = screen.querySelector<HTMLElement>('.find')!;
  let hasLeft = false;
  const update = () => {
    if (hasLeft === scrollY > 8) return;
    hasLeft = !hasLeft;
    findOut.classList.toggle('is-active', hasLeft);
    if (hasLeft) drive.spin();
  };
  update();
  addEventListener('scroll', update, { passive: true });
  setUpMenu(screen.querySelector('details')!);
  return [drive];
}
