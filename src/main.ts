import { stickAtEnd } from './engine/screens';
import { play } from './engine/stage';
import { setUpBar } from './nav/bar';
import { setUpMenu } from './nav/menu';
import { createAgent } from './screens/agent';
import { createClosing } from './screens/closing';
import { createDemo } from './screens/demo';
import { createFooter } from './screens/footer';
import { createHome } from './screens/home';
import { createNames } from './screens/names';
import { createSafety } from './screens/safety';
import { createSteps } from './screens/steps';
import { createVerdicts } from './screens/verdicts';
import { setUpScrolling } from './scroll';

const screen = (id: string) => document.getElementById(id)!;

const pictures = [
  ...createHome(screen('home')),
  ...createNames(screen('names')),
  ...createVerdicts(screen('verdicts')),
  ...createSteps(screen('how')),
  ...createDemo(screen('trash')),
  ...createAgent(screen('agent')),
  ...createSafety(screen('safety')),
  ...createClosing(screen('install')),
  ...createFooter(screen('footer')),
];

stickAtEnd();
setUpBar(document.querySelector('.top')!, document.querySelector('.to-top')!);
setUpMenu(document.querySelector('.nav-menu')!);
setUpScrolling();
play(pictures);
