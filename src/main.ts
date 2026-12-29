import { stickAtEnd } from './engine/screens';
import { play } from './engine/stage';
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
  ...createSafety(screen('safety')),
  ...createClosing(screen('install')),
  ...createFooter(screen('footer')),
];

stickAtEnd();
setUpScrolling();
play(pictures);
