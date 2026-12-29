import { OBJECTS } from '../../art/objects';
import { reducedMotion } from '../../engine/css';
import type { Picture } from '../../engine/stage';
import { ObjectPicture } from './object-picture';
import { Panels } from './panels';

export function createSafety(screen: HTMLElement): Picture[] {
  const panels = new Panels(screen, () => {
    if (reducedMotion.matches) for (const picture of pictures) picture.drawStill();
  });
  const pictures = OBJECTS.map((object, i) => new ObjectPicture(panels, i, object));
  return pictures;
}
