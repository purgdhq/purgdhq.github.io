import { drive } from './drive';
import { four } from './four';
import { glide, rise, snap } from './glide';
import { names } from './names';
import { show, start } from './stage';
import { steps } from './steps';

// The phone menu closes once something in it is picked, or on a tap elsewhere.
const menu = document.querySelector('details')!;
addEventListener('click', (e) => { if (menu.open && !(e.target as Element).closest('summary')) menu.open = false; });

const disk = document.querySelector<HTMLCanvasElement>('#drive')!;
show(drive(disk));
show(names(document.querySelector<HTMLCanvasElement>('#wall')!));
show(four(document.querySelector<HTMLCanvasElement>('#bars')!));
show(steps(document.querySelector<HTMLElement>('.steps')!));
glide(document.querySelector<HTMLAnchorElement>('.find')!, () => disk.click());
rise();
snap();
start();
