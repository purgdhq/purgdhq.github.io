import guide from '../../../build/guide.md?raw';
import { setUpCopyButton } from '../../engine/copy';
import type { Picture } from '../../engine/stage';
import { BotPicture } from './bot-picture';

/** A chat that waits for the visitor's answer. They can change it. */
export function createAgent(screen: HTMLElement): Picture[] {
  const choices = [...screen.querySelectorAll<HTMLElement>('.chat-choices button')];
  const replies = screen.querySelectorAll<HTMLElement>('.chat-reply');
  choices.forEach((choice, chosen) =>
    choice.addEventListener('click', () => {
      choices.forEach((other, i) => (other.ariaPressed = String(i === chosen)));
      replies.forEach((reply, i) => reply.classList.toggle('is-shown', i === chosen));
    }),
  );
  setUpCopyButton(screen.querySelector('.copy-guide')!, guide);
  return [new BotPicture(screen.querySelector('.bot')!)];
}
