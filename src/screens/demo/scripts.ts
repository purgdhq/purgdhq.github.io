import { progress } from '../../engine/math';

/** Times are in milliseconds after the command has started. */
type Line = string | ((now: number) => string);

export interface Row {
  /** When it fades in. Its place is kept free from the start, so nothing ever moves. */
  at: number;
  html: (now: number) => string;
}

interface Script {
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
  unknown: dim('[!]'),
  picked: bold(`[${tick}]`),
};

/** Before a name. U+FE0E keeps phones from drawing it as an emoji. */
const OPENS = ` ${span('sign', '▶\uFE0E')} `;
const IS_OPEN = ` ${span('sign', '▼\uFE0E')} `;

interface Item {
  box: keyof typeof BOX;
  size: string;
  name: string;
  last?: string;
  opens?: boolean;
  isOpen?: boolean;
  isInside?: boolean;
}

/** What purgd showed on a made-up computer, safest first. */
const PACKAGES: Item = {
  box: 'safe',
  size: '1.1 GB',
  name: 'Package caches',
  last: 'today',
  opens: true,
};
const IN_PACKAGES: Item[] = [
  { box: 'safe', size: '650 MB', name: 'npm cache', last: 'today', isInside: true },
  { box: 'safe', size: '210 MB', name: 'Cargo packages', last: 'today', isInside: true },
  { box: 'safe', size: '78 MB', name: 'Yarn cache', last: 'yesterday', isInside: true },
  { box: 'safe', size: '64 MB', name: 'uv cache', last: '5 days ago', isInside: true },
  { box: 'safe', size: '51 MB', name: 'pip cache', last: '3 weeks ago', isInside: true },
];
const FIREFOX: Item = { box: 'safe', size: '340 MB', name: 'Firefox cache', last: 'today' };
const SMALL_SAFE: Item[] = [
  { box: 'safe', size: '32 MB', name: 'Thumbnails', last: 'today' },
  { box: 'safe', size: '29 MB', name: 'Go build cache', last: '3 days ago' },
];
const MACHINES: Item = {
  box: 'look',
  size: '1.6 GB',
  name: 'VirtualBox machines',
  last: '5 months ago',
};
const RUST: Item = {
  box: 'look',
  size: '170 MB',
  name: 'Rust build output (old-app)',
  last: '12 months ago',
};
const GRADLE: Item = { box: 'look', size: '18 MB', name: 'Gradle cache', last: '5 months ago' };
const GAMES: Item = {
  box: 'unknown',
  size: '4.5 GB',
  name: 'Games',
  last: 'yesterday',
  opens: true,
};
const VIDEOS: Item = {
  box: 'none',
  size: '1.1 GB',
  name: 'Videos',
  last: '3 weeks ago',
  opens: true,
};
const DOWNLOADS: Item = {
  box: 'none',
  size: '310 MB',
  name: 'Downloads',
  last: 'last week',
  opens: true,
};
/** Always at the end. */
const STAYS: Item[] = [
  { box: 'none', size: '420 MB', name: 'In use', opens: true },
  { box: 'none', size: '480 MB', name: 'Duplicates', last: 'purgd clean duplicates' },
  { box: 'none', size: '416 MB', name: 'Kept by your apps', opens: true },
];
const BELOW_PACKAGES = [
  FIREFOX,
  ...SMALL_SAFE,
  MACHINES,
  RUST,
  GRADLE,
  GAMES,
  VIDEOS,
  DOWNLOADS,
  ...STAYS,
];
const SAFEST = [PACKAGES, ...BELOW_PACKAGES];
const OPENED = [{ ...PACKAGES, isOpen: true }, ...IN_PACKAGES, ...BELOW_PACKAGES];
const BELOW_GAMES = [
  MACHINES,
  VIDEOS,
  PACKAGES,
  FIREFOX,
  DOWNLOADS,
  RUST,
  ...SMALL_SAFE,
  GRADLE,
  ...STAYS,
];
const LARGEST = [GAMES, ...BELOW_GAMES];
/** What is left after everything ticked has moved. */
const LEFT = [MACHINES, VIDEOS, DOWNLOADS, RUST, GRADLE, ...STAYS];
const TICKED: Item[] = [{ ...GAMES, box: 'picked' }, ...BELOW_GAMES];

const MOVED = [
  ['650 MB', 'npm cache'],
  ['340 MB', 'Firefox cache'],
  ['210 MB', 'Cargo packages'],
  ['78 MB', 'Yarn cache'],
  ['64 MB', 'uv cache'],
  ['51 MB', 'pip cache'],
  ['32 MB', 'Thumbnails'],
  ['29 MB', 'Go build cache'],
];

/**
 * The list as purgd draws it, with the row that the user is on in a shade. A narrow window has no
 * room for the last column, and ↓ at its end says that there is more.
 */
function table(
  items: Item[],
  current: number,
  titles: string,
  lastTitle: string,
  isNarrow: boolean,
  most = items.length,
): string[] {
  const lastWidth = Math.max(...items.map(({ last }) => last?.length ?? 0), 14);
  const inLast = (text: string) => (isNarrow ? '' : dim(text.padEnd(lastWidth)));
  const rows = items.slice(0, most).map((item, i) => {
    const { box, size, name, last = '', opens, isOpen, isInside } = item;
    const isHere = i === current;
    const sign = isOpen ? IS_OPEN : opens ? OPENS : '   ';
    const text = name.padEnd((isNarrow ? 29 : 30) - (isInside ? 2 : 0));
    const cells = `${size.padStart(8)}${sign}${isInside ? dim('│ ') : ''}${isOpen ? bold(text) : text}`;
    const row = `${isHere ? bold(' › ') : '   '}${BOX[box]}${cells}${inLast(last)}`;
    const more = i === most - 1 && most < items.length ? dim(isNarrow ? '↓' : '  ↓') : '';
    return isHere ? span('here', `${row}${isNarrow ? ' ' : '   '}`) : row + more;
  });
  return [`${' '.repeat(10)}${dim(titles.padEnd(37))}${inLast(lastTitle)}`, ...rows];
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
  const openKey = listAt + 25 * LINE_MS + 1800;
  const openedAt = openKey + KEY_WORKS_MS;
  const closeKey = openedAt + 2200;
  const closedAt = closeKey + KEY_WORKS_MS;
  const sortKey = closedAt + 700;
  const sortedAt = sortKey + KEY_WORKS_MS;
  const cardKey = sortedAt + 2200;
  const cardAt = cardKey + KEY_WORKS_MS;
  const tickKey = cardAt + 4000;
  const tickedAt = tickKey + KEY_WORKS_MS;
  const cleanKey = tickedAt + 2400;
  const askAt = cleanKey + KEY_WORKS_MS;
  const yesKey = askAt + 2600;
  const moveAt = yesKey + KEY_WORKS_MS;
  const movedAt = moveAt + (MOVED.length + 2) * MOVE_MS;

  const scanning: Line = (now) => {
    const share = progress(now, scanFrom, scanUntil - scanFrom);
    const percent = `${Math.min(99, Math.floor(share * 100))}%`.padStart(3);
    const gigabytes = 10.4 * share;
    const size =
      gigabytes < 1 ? `${Math.round(gigabytes * 1000)} MB` : `${gigabytes.toFixed(1)} GB`;
    const wide = isNarrow ? '' : `${bar(share, 28)}  `;
    return `${spinner(now)}  Scanning  ${wide}${percent}  ${dim(`${size.padStart(7)} of 10.4 GB`)}`;
  };
  const explaining: Line = (now) => `${spinner(now)}  Explaining what was found`;
  const stop = dim('   Ctrl+C stops it.');
  const scanned = `${done}  Scanned 10.4 GB in 2.4 s`;

  const sums = [
    `   ${span('g', 'Safe')} ${bold('1.5 GB')}   ${span('y', 'Needs a look')} ${bold('1.8 GB')}   Unknown ${bold('5.9 GB')}`,
    '',
  ];
  const keys = isNarrow
    ? ['↑↓ move, → opens, Space ticks,', 'Enter explains, s sorts, q leaves']
    : ['↑↓ move, → opens, Space ticks, Enter explains, s sorts, q leaves'];
  const list = (items: Item[], titles: string, about: string, cleans: string) => [
    '',
    scanned,
    '',
    ...(isNarrow ? [] : sums),
    ...table(items, 0, titles, 'Last changed', isNarrow, isNarrow ? 13 : 14),
    '',
    dim(`   ${about}`),
    ...aboutKeys(keys, isNarrow),
    hint(span('g b', `c cleans ${cleans}`)),
  ];
  const safest = (items: Item[]) =>
    list(
      items,
      'Size   Item, safest first',
      isNarrow
        ? 'npm cache, Cargo packages and 3 more'
        : 'npm cache, Cargo packages, Yarn cache, uv cache and pip cache',
      '8 items, 1.5 GB',
    );
  const largest = (items: Item[], cleans: string) => list(items, 'Size ↓ Item', '~/Games', cleans);

  const fact = (name: string, [text, ...more]: string[]) => [
    `   ${dim(name.padEnd(15))}${text}`,
    ...more.map((text) => ' '.repeat(18) + text),
  ];
  const inside = (size: string, name: string, when: string) =>
    `${size.padStart(12)}   ${name.padEnd(18)}${dim(when)}`;
  const card = [
    '',
    scanned,
    '',
    `${title('Games')}  ${span('sign', '●')}  Unknown${bold('4.5 GB'.padStart(isNarrow ? 25 : 57))}`,
    '',
    ...fact(
      'What it is',
      isNarrow ? ["A folder that purgd doesn't", 'know.'] : ["A folder that purgd doesn't know."],
    ),
    ...fact(
      'If it goes',
      isNarrow
        ? [
            'You can bring it back until',
            'you empty the Trash. If it is',
            'synced, it goes on your other',
            'devices too.',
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
    inside('1.1 GB', "Baldur's Gate 3", 'yesterday'),
    inside('710 MB', 'Hades', '8 months ago'),
    dim('      260 MB   1 more'),
    '',
    dim('   Space ticks it, Esc goes back, q leaves'),
  ];

  // The largest moves first.
  const row = (i: number, size: string, name: string, before = '   '): Line => {
    const movesAt = moveAt + (i + 1) * MOVE_MS;
    return (now) => `   ${now >= movesAt ? ` ${done} ` : before}${size.padStart(8)}   ${name}`;
  };
  const moving = MOVED.map(([size, name], i) => row(i + 1, size, name));
  const games = row(0, '4.5 GB', '~/Games', span('y', ' ! '));
  const warning = isNarrow
    ? ["   purgd doesn't know this one, so make sure", '   you check it:']
    : ["   purgd doesn't know this one, so make sure you check it:"];
  const going = (below: Line[]): Line[] => [
    '',
    scanned,
    '',
    ...moving,
    '',
    ...warning,
    games,
    '',
    ...below,
  ];
  const progressing: Line = (now) => {
    const all = MOVED.length + 1;
    const count = Math.min(all, Math.floor((now - moveAt) / MOVE_MS));
    const wide = isNarrow ? '' : `  ${bar(count / all, 20)}`;
    return `${spinner(now)}  ${bold('Moving to the Trash')}  ${dim(`${count} of ${all}`)}${wide}`;
  };
  const moved = `${done}  ${bold('Moved 9 items, 5.9 GB, to the Trash')}`;
  const left = [
    '',
    isNarrow ? scanned : `${scanned}   ${dim('5.9 GB is in the Trash: purgd trash')}`,
    ...(isNarrow
      ? []
      : ['', `   ${span('y', 'Needs a look')} ${bold('1.8 GB')}   Unknown ${bold('1.4 GB')}`]),
    moved,
    ...table(LEFT, 0, 'Size ↓ Item', 'Last changed', isNarrow),
    '',
    dim('   ~/VirtualBox VMs'),
    ...aboutKeys(keys, isNarrow),
  ];
  return {
    command: 'purgd scan',
    rows: play(
      [
        { at: scanFrom, lines: ['', scanning, '', stop] },
        { at: scanUntil, lines: ['', explaining, '', stop] },
        { at: listAt, lines: safest(SAFEST) },
        { at: openedAt, lines: safest(OPENED) },
        { at: closedAt, lines: safest(SAFEST) },
        { at: sortedAt, lines: largest(LARGEST, '8 items, 1.5 GB') },
        { at: cardAt, lines: card },
        { at: tickedAt, lines: largest(TICKED, '9 items, 5.9 GB') },
        {
          at: askAt,
          lines: going([
            `${bold('?')}  Move ${bold('9 items, 5.9 GB')} to the Trash?`,
            `  ${span('r v', '[ Move to Trash ]')}    Cancel`,
            ...(isNarrow ? [] : ['']),
            dim('   Enter confirms, Esc edits the list'),
          ]),
        },
        { at: moveAt, lines: going([progressing]) },
        { at: movedAt, lines: left },
      ],
      listAt,
      4,
    ),
    keys: [
      { at: openKey, name: '→' },
      { at: closeKey, name: '←' },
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
  const cardKey = listAt + 20 * LINE_MS + 1800;
  const cardAt = cardKey + KEY_WORKS_MS;
  const backKey = cardAt + 3000;
  const backAt = backKey + KEY_WORKS_MS;
  const downKey = backAt + 900;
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
    ? ['↑↓ move, → opens, Space ticks, r restores,', 'd deletes for good, s sorts, q leaves']
    : ['↑↓ move, → opens, Space ticks, r restores, d deletes for good, s sorts,', 'q leaves'];
  const list = (current: number, isTicked = false, isRestored = false) => {
    const trashed = [['4.5 GB', 'Games'], ...(isRestored ? MOVED.slice(1) : MOVED)];
    const items = trashed.map(([size, name], i): Item => {
      const box = isTicked && i === current ? 'picked' : 'free';
      return { box, size, name, last: 'today', opens: i === 0 };
    });
    const titles = isNarrow ? 'Size   Item, newest first' : 'Size   Item';
    return [
      ...(isRestored
        ? [...head('5.3 GB').slice(0, -1), `${done}  ${bold('Restored npm cache, 650 MB')}`]
        : head('5.9 GB')),
      ...table(items, current, titles, 'Moved ↓', isNarrow),
      '',
      dim(
        `   ${isRestored ? '~/.cache/mozilla/firefox' : current === 0 ? '~/Games' : '~/.npm/_cacache'}`,
      ),
      ...aboutKeys(keys, isNarrow),
      isTicked ? hint(span('g b', 'r restores or d deletes 1 item, 650 MB')) : '',
    ];
  };
  const card = [
    ...head('5.9 GB'),
    `${title('Games')}  ${span('sign', '●')}  In the Trash${bold('4.5 GB'.padStart(isNarrow ? 20 : 52))}`,
    '',
    `   ${dim('Path'.padEnd(15))}~/Games`,
    `   ${dim('Moved'.padEnd(15))}today, by purgd`,
    '',
    ...(isNarrow
      ? ['r restores it, d deletes it for good,', 'Esc goes back']
      : ['r restores it, d deletes it for good, Esc goes back']
    ).map((text) => dim(`   ${text}`)),
  ];
  const npm = '  650 MB   ~/.npm/_cacache';
  const restoring: Line = (now) =>
    `${spinner(now)}  ${bold('Restoring')}  ${dim('0 of 1')}  ${bar(0, 20)}`;

  return {
    command: 'purgd trash',
    rows: play(
      [
        { at: listAt, lines: list(0) },
        { at: cardAt, lines: card },
        { at: backAt, lines: list(0) },
        { at: downAt, lines: list(1) },
        { at: tickedAt, lines: list(1, true) },
        { at: restoreAt, lines: [...head('5.9 GB'), `      ${npm}`, '', restoring] },
        { at: restoredAt, lines: list(1, false, true) },
      ],
      listAt,
    ),
    keys: [
      { at: cardKey, name: 'Enter' },
      { at: backKey, name: 'Esc' },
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
