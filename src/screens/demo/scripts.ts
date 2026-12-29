import { easeInOut, progress } from '../../engine/math';

/** Times are in milliseconds after the command has started. */
export interface Row {
  /** When it fades in. Its place is kept free from the start, so nothing ever moves. */
  at: number;
  html: string | ((now: number) => string);
  /** When it fades back, because it is dealt with. */
  dimAt?: number;
}

export interface Script {
  command: string;
  rows: Row[];
  keys: { at: number; name: string }[];
  /** When the last thing has happened. */
  end: number;
}

const LINE_MS = 170;
/** From pressing a key to what it does. */
const KEY_WORKS_MS = 450;
const SPINNER = [...'⠋⠙⠹⠸⠼⠴⠦⠧'];

const span = (name: string, text: string) => `<i class="${name}">${text}</i>`;
/** Left out on small screens. */
const wide = (text: string) => span('wide', text);
const blank: Row = { at: 0, html: '' };

const spinner = (now: number) => span('g spinner', SPINNER[Math.floor(now / 110) % SPINNER.length]);
const done = span('g', '✓');
const bar = (share: number, color = 'g') =>
  `<i class="bar ${color}"><i style="transform:scaleX(${share.toFixed(4)})"></i></i>`;

const hint = (at: number, title: string, command: string, text: string): Row[] => [
  { at, html: span('g', `┃ ${title}`) },
  { at: at + LINE_MS, html: `${span('g', '┃')} ${span('b', command)}   ${span('d', text)}` },
];

function step(at: number, until: number, doing: string, did: string, detail: string): Row {
  return {
    at,
    html: (now) =>
      now < until
        ? `${spinner(now)}  ${span('b', doing)}`
        : `${done}  ${span('b', did.padEnd(27))}${span('d', detail)}`,
  };
}

function scan(): Script {
  const from = 2700;
  const until = 7700;
  const total = (at: number, color: string, name: string, size: string, rest: string): Row => ({
    at,
    html: `   ${span(color, name.padEnd(15))}${span('b', size.padStart(7))}   ${rest}`,
  });
  return {
    command: 'purgd scan',
    rows: [
      blank,
      step(200, 1200, 'Finding your home folder', 'Found your home folder', '25.6 GB used'),
      step(1400, 2500, 'Checking running programs', 'Checked running programs', '212 programs'),
      {
        at: from,
        html: (now) => {
          const share = easeInOut(progress(now, from, until - from));
          const sign = share < 1 ? spinner(now) : done;
          const name = (share < 1 ? 'Scanning' : 'Scanned').padEnd(27);
          const percent = `${Math.floor(share * 100)}%`.padStart(4);
          return `${sign}  ${span('b', name)}${bar(share)} ${span('b', percent)}`;
        },
      },
      step(7900, 8900, 'Explaining what was found', 'Explained what was found', '18 items'),
      blank,
      total(9400, 'g', 'Safe to clean', '6.0 GB', span('d', '16 items')),
      total(9800, 'y', 'Needs a look', '1.4 GB', span('d', ' 2 items')),
      total(10200, 'd', 'Kept', '18.0 GB', span('d', 'your files')),
      blank,
      ...hint(11000, 'Ready to free 6.0 GB?', 'purgd clean', 'See the plan first.'),
    ],
    keys: [],
    end: 11200,
  };
}

const ITEMS = [
  ['2.3 GB', 'Telegram media', '~/.var/app/…/temp_data'],
  ['1.1 GB', 'npm cache', '~/.npm/_cacache'],
  ['930 MB', 'Cargo packages', '~/.cargo/registry'],
  ['422 MB', 'Firefox cache', '~/.cache/mozilla'],
  ['314 MB', 'Slack web cache', '~/.config/Slack/Cache'],
  ['249 MB', 'uv cache', '~/.cache/uv'],
  ['133 MB', 'pip cache', '~/.cache/pip'],
  ['87 MB', 'Thumbnails', '~/.cache/thumbnails'],
];
const COUNT = 16;
const LIST_AT = 700;
const LIST_ENDS = LIST_AT + (ITEMS.length + 1) * LINE_MS;

const title = (name: string, text: string, more: string): Row => ({
  at: 250,
  html: `   ${span('v', ` ${name} `)}  ${span('d', text + wide(more))}`,
});
const more = (dimAt?: number): Row => ({
  at: LIST_AT + ITEMS.length * LINE_MS,
  html: `${' '.repeat(18)}${span('d', `${ITEMS.length} of ${COUNT}, ↑↓ for more`)}`,
  dimAt,
});

function clean(): Script {
  const enterAt = LIST_ENDS + 3000;
  const from = enterAt + KEY_WORKS_MS;
  const eachMs = 300;
  const until = from + COUNT * eachMs;
  return {
    command: 'purgd clean',
    rows: [
      blank,
      title('Plan', '16 safe items, 6.0 GB.', ' Space toggles, Enter confirms.'),
      blank,
      ...ITEMS.map(([size, name, path], i) => ({
        at: LIST_AT + i * LINE_MS,
        html: `   ${span('g', '[✓]')}  ${span('b', size.padStart(7))}   ${span('b', name.padEnd(18))}${wide(span('d', path))}`,
        dimAt: from + (i + 1) * eachMs,
      })),
      more(until),
      blank,
      {
        at: LIST_ENDS + 300,
        html: (now) => {
          if (now < from) return `?  Move ${span('b', '16 items, 6.0 GB,')} to the Trash?`;
          if (now >= until) return `${done}  ${span('b', 'Moved 6.0 GB, 16 items, to the Trash')}`;
          const moved = Math.floor((now - from) / eachMs);
          return `${spinner(now)}  ${span('b', 'Moving to the Trash')}  ${span('d', `${moved} of ${COUNT}`)}`;
        },
      },
      {
        at: LIST_ENDS + 300,
        html: (now) =>
          now < from
            ? `   ${span('r v', '[ Move to Trash ]')}   Cancel`
            : `   ${bar(progress(now, from, until - from))}`,
      },
      blank,
      ...hint(until + 700, 'Changed your mind?', 'purgd trash', 'Bring anything back.'),
    ],
    keys: [{ at: enterAt, name: 'Enter' }],
    end: until + 900,
  };
}

function trash(): Script {
  const downAt = LIST_ENDS + 1800;
  const spaceAt = downAt + 1900;
  const restoreAt = spaceAt + 2100;
  const from = restoreAt + KEY_WORKS_MS;
  const until = from + 1500;
  const chosen = 1;
  return {
    command: 'purgd trash',
    rows: [
      blank,
      title('Trash', '16 items, 6.0 GB.', ' They still take space until deleted.'),
      blank,
      ...ITEMS.map(([size, name, path], i) => ({
        at: LIST_AT + i * LINE_MS,
        html: (now: number) => {
          const current = now < downAt + KEY_WORKS_MS ? 0 : chosen;
          const isTicked = i === chosen && now >= spaceAt + KEY_WORKS_MS;
          const box = isTicked ? span('g', '[✓]') : span('d', '[ ]');
          return ` ${i === current ? '›' : ' '} ${box}  ${span('b', size.padStart(7))}   ${path.padEnd(26)}${wide(span('d', name))}`;
        },
        dimAt: i === chosen ? until : undefined,
      })),
      more(),
      blank,
      { at: LIST_ENDS + 200, html: `   ${span('d', '↑↓ move, Space select, r restore')}` },
      blank,
      {
        at: spaceAt + KEY_WORKS_MS,
        html: (now) => {
          if (now < from) return `   ${span('b', 'Restore 1')}`;
          if (now < until) return `${spinner(now)}  ${span('b', 'Restoring')}`;
          return `${done}  ${span('b', 'Restored 1.1 GB, 1 item')}`;
        },
      },
    ],
    keys: [
      { at: downAt, name: '↓' },
      { at: spaceAt, name: 'Space' },
      { at: restoreAt, name: 'r' },
    ],
    end: until,
  };
}

export const SCRIPTS = [scan(), clean(), trash()];
/** The one that shows how to bring things back. */
export const TRASH = 2;
