import { stickAtEnd } from './engine/screens';
import { play } from './engine/stage';
import { createHome } from './screens/home';
import { createNames } from './screens/names';
import { createSteps } from './screens/steps';
import { createUndo } from './screens/undo';
import { createVerdicts } from './screens/verdicts';
import { setUpScrolling } from './scroll';

const screen = (id: string) => document.getElementById(id)!;

const pictures = [
  ...createHome(screen('home')),
  ...createNames(screen('names')),
  ...createVerdicts(screen('verdicts')),
  ...createSteps(screen('how')),
  ...createUndo(screen('trash')),
];

stickAtEnd();
setUpScrolling();
play(pictures);
