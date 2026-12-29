import recordings from './recordings.json';

export const COMMANDS = ['scan', 'clean', 'trash'] as const;
export type Command = (typeof COMMANDS)[number];

const FIRST_KEY_AT = 500;
const KEY_MS = 65;
const ENTER_MS = 350;
/** How long the end can be read. */
const STAY_MS = 4200;
const PROMPT = '<i class="g">$</i> ';
const CURSOR = '<i class="cursor"> </i>';

interface Size {
  /** Every different line that purgd printed, as HTML. */
  lines: string[];
  /** For each command the moments at which its output changed: milliseconds, and the lines that were there. */
  commands: Record<Command, number[][]>;
}

/** What purgd really printed for a command, in a terminal of one size, with the typing before it. */
export class Recording {
  readonly duration: number;
  private readonly typed: string;
  private readonly startsAt: number;
  private readonly lines: string[];
  private readonly moments: number[][];

  constructor(command: Command, size: 'wide' | 'small') {
    const { lines, commands }: Size = recordings[size];
    this.lines = lines;
    this.moments = commands[command];
    this.typed = `purgd ${command}`;
    this.startsAt = FIRST_KEY_AT + this.typed.length * KEY_MS + ENTER_MS;
    this.duration = this.startsAt + this.moments.at(-1)![0] + STAY_MS;
  }

  /** What the terminal shows after so many milliseconds, as HTML. */
  screenAt(time: number): string {
    if (time < this.startsAt) {
      const keys = Math.max(0, Math.floor((time - FIRST_KEY_AT) / KEY_MS) + 1);
      return PROMPT + this.typed.slice(0, keys) + CURSOR;
    }
    const passed = this.moments.filter(([at]) => at <= time - this.startsAt).length;
    const [, ...lines] = this.moments[passed - 1];
    return lines.map((line) => this.lines[line]).join('\n');
  }
}
