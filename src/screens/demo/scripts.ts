import { progress } from '../../engine/math';

/** Times are in milliseconds after the command has started. */
type Line = string | ((now: number) => string);

export interface Row {
  /** When it fades in. Its place is kept free from the start, so nothing ever moves. */
  at: number;
  html: (now: number) => string;
}

export interface Script {
  command: string;
  rows: Row[];
  keys: { at: number; name: string }[];
  /** When the last thing has happened. */
  end: number;
}

/** What the terminal shows from a moment on. It takes the place of the one before at once. */
interface Scene {
  at: number;
  lines: Line[];
}

const LINE_MS = 90;
/** From pressing a key to what it does. */
const KEY_WORKS_MS = 450;
const MOVE_MS = 300;
const SPINNER = [...'⠋⠙⠹⠸⠼⠴⠦⠧'];

const span = (name: string, text: string) => `<i class="${name}">${text}</i>`;
const dim = (text: string) => span('d', text);
const bold = (text: string) => span('b', text);
const spinner = (now: number) => span('g sign', SPINNER[Math.floor(now / 110) % SPINNER.length]);
const tick = span('sign', '✓');
const done = span('g', tick);
const bar = (share: number, cells: number) =>
  `<i class="bar g" style="width:${cells}ch"><i style="transform:scaleX(${share.toFixed(4)})"></i></i>`;
const hint = (html: string) => `${span('hint-bar', '')}  ${html}`;
const title = (name: string) => `   ${span('v', ` ${name} `)}`;

const BOX = {
  /** It can't be ticked itself. */
  none: '   ',
  free: '[ ]',
  look: span('y', '[!]'),
  safe: span('g', `[${tick}]`),
  /** What purgd doesn't know has no colour. */
  unknown: bold(`[${tick}]`),
};

/** Before the name of a folder. U+FE0E keeps phones from drawing it as an emoji. */
const OPENS = ` ${dim(span('sign', '▶\uFE0E'))} `;

interface Item {
  box: keyof typeof BOX;
  size: string;
  name: string;
  when: string;
  opens?: boolean;
}

/** The home that purgd was started in to write these screens down, the largest first. */
const FOUND: Item[] = [
  { box: 'free', size: '4.5 GB', name: 'Games', when: 'yesterday', opens: true },
  { box: 'free', size: '1.6 GB', name: 'VirtualBox VMs', when: '5 months ago', opens: true },
  { box: 'none', size: '1.1 GB', name: 'Videos', when: '3 weeks ago', opens: true },
  { box: 'safe', size: '650 MB', name: 'npm cache', when: 'today' },
  { box: 'free', size: '480 MB', name: 'dev', when: 'today', opens: true },
  { box: 'none', size: '310 MB', name: 'Downloads', when: 'last week', opens: true },
  { box: 'none', size: '290 MB', name: 'Pictures', when: 'today', opens: true },
  { box: 'safe', size: '210 MB', name: 'Cargo packages', when: 'today' },
  { box: 'look', size: '170 MB', name: 'Rust build output', when: '12 months ago' },
  { box: 'safe', size: '78 MB', name: 'Slack web cache', when: 'yesterday' },
  { box: 'safe', size: '64 MB', name: 'uv cache', when: '5 days ago' },
  { box: 'safe', size: '51 MB', name: 'pip cache', when: '3 weeks ago' },
  { box: 'safe', size: '32 MB', name: 'Thumbnails', when: 'today' },
  { box: 'safe', size: '29 MB', name: 'Discord web cache', when: 'yesterday' },
  { box: 'safe', size: '21 MB', name: 'Bun cache', when: '4 weeks ago' },
  { box: 'safe', size: '18 MB', name: 'Gradle cache', when: '5 months ago' },
];
const SAFEST = [
  ...FOUND.filter(({ box }) => box === 'safe'),
  ...FOUND.filter(({ box }) => box === 'look'),
  ...FOUND.filter(({ box }) => box === 'free' || box === 'none'),
];
const MOVED = [
  ['4.5 GB', 'Games'],
  ['650 MB', 'npm cache'],
  ['210 MB', 'Cargo packages'],
  ['78 MB', 'Slack web cache'],
  ['64 MB', 'uv cache'],
  ['51 MB', 'pip cache'],
  ['32 MB', 'Thumbnails'],
  ['29 MB', 'Discord web cache'],
  ['21 MB', 'Bun cache'],
  ['18 MB', 'Gradle cache'],
];

/**
 * The list as purgd draws it. A narrow window has no room for when things changed. ↓ at the end of
 * the last row says that there is more.
 */
function table(
  items: Item[],
  current: number,
  when: string,
  isNarrow: boolean,
  hasMore = false,
  titles = 'Size ↓ Item',
): string[] {
  const last = (text: string) => (isNarrow ? '' : dim(text.padEnd(16)));
  const rows = items.map(({ box, size, name, when, opens }, i) => {
    const here = i === current ? bold('›') : ' ';
    const more = hasMore && i === items.length - 1 ? dim('↓') : '';
    const cells = `${size.padStart(8)}${opens ? OPENS : '   '}${name.padEnd(isNarrow ? 26 : 30)}`;
    return ` ${here} ${BOX[box]}${cells}${last(when)}${more}`;
  });
  return [`${' '.repeat(10)}${dim(titles.padEnd(37))}${last(when)}`, ...rows];
}

/** The keys come before the hint. A low window has no empty line between them. */
const aboutKeys = (keys: string[], isNarrow: boolean) => [
  ...keys.map((text) => dim(`   ${text}`)),
  ...(isNarrow ? [] : ['']),
];

/** The first lines are there at once, the others fade in with the list. Then they only change where they are. */
function play(scenes: Scene[], listAt: number, atOnce = 0): Row[] {
  const count = Math.max(...scenes.map(({ lines }) => lines.length));
  return Array.from({ length: count }, (_, i) => ({
    at: i < atOnce ? scenes[0].at : listAt + (i - atOnce) * LINE_MS,
    html: (now) => {
      const line = scenes.filter(({ at }) => now >= at).at(-1)?.lines[i] ?? '';
      return typeof line === 'string' ? line : line(now);
    },
  }));
}

function clean(isNarrow: boolean): Script {
  const scanFrom = 200;
  const scanUntil = scanFrom + 2400;
  const listAt = scanUntil + 700;
  const sortKey = listAt + 25 * LINE_MS + 1800;
  const sortedAt = sortKey + KEY_WORKS_MS;
  const cardKey = sortedAt + 2200;
  const cardAt = cardKey + KEY_WORKS_MS;
  const tickKey = cardAt + 4000;
  const tickedAt = tickKey + KEY_WORKS_MS;
  const cleanKey = tickedAt + 2400;
  const askAt = cleanKey + KEY_WORKS_MS;
  const yesKey = askAt + 2600;
  const moveAt = yesKey + KEY_WORKS_MS;
  const movedAt = moveAt + (MOVED.length + 1) * MOVE_MS;

  const scanning: Line = (now) => {
    const share = progress(now, scanFrom, scanUntil - scanFrom);
    const percent = `${Math.min(99, Math.floor(share * 100))}%`.padStart(3);
    const gigabytes = 27.3 * share;
    const size =
      gigabytes < 1 ? `${Math.round(gigabytes * 1000)} MB` : `${gigabytes.toFixed(1)} GB`;
    const wide = isNarrow ? '' : `${bar(share, 28)}  `;
    return `${spinner(now)}  Scanning  ${wide}${percent}  ${dim(`${size.padStart(7)} of 27.3 GB`)}`;
  };
  const explaining: Line = (now) => `${spinner(now)}  Explaining what was found`;
  const stop = dim('   Ctrl+C stops it.');
  const scanned = `${done}  Scanned 27.3 GB in 2.4 s`;

  const sums = [
    `   ${span('g', 'Safe')} ${bold('1.2 GB')}   ${span('y', 'Needs a look')} ${bold('170 MB')}   Unknown ${bold('8.2 GB')}`,
    '',
  ];
  const keys = isNarrow
    ? ['↑↓ move, → opens, Space ticks,', 'Enter explains, s sorts, q leaves']
    : ['↑↓ move, → opens, Space ticks, Enter explains, s sorts, q leaves'];
  const list = (items: Item[], cleans: string, titles?: string) => [
    '',
    scanned,
    '',
    ...(isNarrow ? [] : sums),
    ...table(items.slice(0, isNarrow ? 13 : 14), 0, 'Last changed', isNarrow, true, titles),
    '',
    dim(items[0].name === 'Games' ? '   ~/Games, → opens its 4 folders' : '   ~/.npm/_cacache'),
    ...aboutKeys(keys, isNarrow),
    hint(span('g b', `c cleans ${cleans}`)),
  ];

  const fact = (name: string, [text, ...more]: string[]) => [
    `   ${dim(name.padEnd(15))}${text}`,
    ...more.map((text) => ' '.repeat(18) + text),
  ];
  const inside = (size: string, name: string, when: string) =>
    `${size.padStart(12)}   ${name.padEnd(isNarrow ? 15 : 18)}${dim(when)}`;
  const card = [
    '',
    scanned,
    '',
    `${title('Games')}  ${span('sign', '●')}  Unknown${bold('4.5 GB'.padStart(isNarrow ? 25 : 57))}`,
    '',
    ...fact(
      'What it is',
      isNarrow ? ['A folder that purgd', "doesn't know."] : ["A folder that purgd doesn't know."],
    ),
    ...fact(
      'If it goes',
      isNarrow
        ? [
            'You can bring it back',
            'until you empty the Trash.',
            'If it is synced, it goes',
            'on your other devices too.',
          ]
        : [
            'You can bring it back until you empty the Trash. If it is',
            'synced, it goes on your other devices too.',
          ],
    ),
    ...fact('Path', ['~/Games']),
    ...fact('Last changed', ['yesterday']),
    '',
    dim(inside('Size', 'Inside', 'Last changed')),
    inside('2.4 GB', 'Witcher 3', '2 years ago'),
    inside('1.1 GB', isNarrow ? 'Baldu…Gate 3' : "Baldur's Gate 3", 'yesterday'),
    inside('710 MB', 'Hades', '8 months ago'),
    dim('      260 MB   1 more'),
    '',
    dim('   Space ticks it, Esc goes back, q leaves'),
  ];

  const going = (below: Line[]): Line[] => [
    '',
    scanned,
    '',
    ...MOVED.map(([size, name], i): Line => {
      const movesAt = moveAt + (i + 1) * MOVE_MS;
      const sign = (now: number) => (now >= movesAt ? ` ${done} ` : '   ');
      return (now) => `   ${sign(now)}${size.padStart(8)}   ${name}`;
    }),
    '',
    ...below,
  ];
  const moving: Line = (now) => {
    const count = Math.min(MOVED.length, Math.floor((now - moveAt) / MOVE_MS));
    const text = dim(`${String(count).padStart(2)} of ${MOVED.length}`);
    const wide = isNarrow ? '' : `  ${bar(count / MOVED.length, 20)}`;
    return `${spinner(now)}  ${bold('Moving to the Trash')}  ${text}${wide}`;
  };
  const next = 'To free the space, empty the Trash with';
  const command = bold('purgd trash');

  const ticked = FOUND.map((item, i): Item => (i === 0 ? { ...item, box: 'unknown' } : item));
  return {
    command: 'purgd scan',
    rows: play(
      [
        { at: scanFrom, lines: ['', scanning, '', stop] },
        { at: scanUntil, lines: ['', explaining, '', stop] },
        { at: listAt, lines: list(SAFEST, '9 items, 1.2 GB', 'Size   Item, safest first') },
        { at: sortedAt, lines: list(FOUND, '9 items, 1.2 GB') },
        { at: cardAt, lines: card },
        { at: tickedAt, lines: list(ticked, '10 items, 5.6 GB') },
        {
          at: askAt,
          lines: going([
            `${bold('?')}  Move ${bold('10 items, 5.6 GB')} to the Trash?`,
            `  ${span('r v', '[ Move to Trash ]')}    Cancel`,
            '',
            dim('   Enter confirms, Esc edits the list'),
          ]),
        },
        { at: moveAt, lines: going([moving]) },
        {
          at: movedAt,
          lines: going([
            `${done}  ${bold('Moved 5.6 GB, 10 items to the Trash')}`,
            '',
            ...(isNarrow ? [hint(next), hint(command)] : [hint(`${next} ${command}`)]),
          ]),
        },
      ],
      listAt,
      4,
    ),
    keys: [
      { at: sortKey, name: 's' },
      { at: cardKey, name: 'Enter' },
      { at: tickKey, name: 'Space' },
      { at: cleanKey, name: 'c' },
      { at: yesKey, name: 'Enter' },
    ],
    end: movedAt,
  };
}

function trash(isNarrow: boolean): Script {
  const listAt = 250;
  const downKey = listAt + 20 * LINE_MS + 1800;
  const downAt = downKey + KEY_WORKS_MS;
  const tickKey = downAt + 1400;
  const tickedAt = tickKey + KEY_WORKS_MS;
  const restoreKey = tickedAt + 2100;
  const restoreAt = restoreKey + KEY_WORKS_MS;
  const restoredAt = restoreAt + 1500;

  const head = (size: string) => {
    const note = isNarrow ? '' : `  ${dim('It still takes space until you empty it.')}`;
    return ['', `${title('Trash')}  ${bold(size)}${note}`, ''];
  };
  const keys = isNarrow
    ? ['↑↓ move, → opens, Space ticks,', 'r restores, d deletes for good, s sorts,', 'q leaves']
    : ['↑↓ move, → opens, Space ticks, r restores, d deletes for good, s sorts,', 'q leaves'];
  const list = (current: number, tickedRow: number, place: string, next = '') => {
    const items = MOVED.map(([size, name], i): Item => {
      return { box: i === tickedRow ? 'unknown' : 'free', size, name, when: 'today', opens: true };
    });
    return [
      ...head('5.6 GB'),
      ...table(items, current, 'Moved', isNarrow),
      '',
      dim(`   Was at ${place}`),
      ...aboutKeys(keys, isNarrow),
      next,
    ];
  };
  const restores = hint(span('g b', 'r restores 1 item, 650 MB'));
  const npm = '  650 MB   ~/.npm/_cacache';
  const restoring: Line = (now) =>
    `${spinner(now)}  ${bold('Restoring')}  ${dim('0 of 1')}  ${bar(0, 20)}`;

  return {
    command: 'purgd trash',
    rows: play(
      [
        { at: listAt, lines: list(0, -1, '~/Games') },
        { at: downAt, lines: list(1, -1, '~/.npm/_cacache') },
        { at: tickedAt, lines: list(1, 1, '~/.npm/_cacache', restores) },
        { at: restoreAt, lines: [...head('5.6 GB'), `      ${npm}`, '', restoring] },
        {
          at: restoredAt,
          lines: [
            ...head('5.0 GB'),
            `    ${done} ${npm}`,
            '',
            `${done}  ${bold('Restored 650 MB, 1 item')}`,
          ],
        },
      ],
      listAt,
    ),
    keys: [
      { at: downKey, name: '↓' },
      { at: tickKey, name: 'Space' },
      { at: restoreKey, name: 'r' },
    ],
    end: restoredAt,
  };
}

export const scripts = (isNarrow: boolean) => [clean(isNarrow), trash(isNarrow)];
/** The one that shows how to bring things back. */
export const TRASH = 1;
