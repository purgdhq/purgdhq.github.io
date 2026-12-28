import { AMBER, GREEN } from '../engine/glyphs';

export interface Item {
  /** What purgd calls it. */
  name: string;
  /** What it is called on the disk. */
  folder: string;
  size: number;
  unit: 'GB' | 'MB';
  verdict: 'Safe' | 'Needs a look';
  note: string;
  /** What `purgd explain` says, word for word from purgd's catalog. */
  facts: [question: string, answer: string][];
}

export const ITEMS: Item[] = [
  {
    name: 'Telegram media',
    folder: '~/.var/app/…/temp_data',
    size: 2.3,
    unit: 'GB',
    verdict: 'Safe',
    note: 'Downloaded again when you open them.',
    facts: [
      ['What it is', 'Pictures, videos and files from your chats.'],
      ['If removed', 'Downloaded again when you open them.'],
      ['Comes back', 'Yes, as you use it.'],
    ],
  },
  {
    name: 'npm cache',
    folder: '~/.npm/_cacache',
    size: 1.1,
    unit: 'GB',
    verdict: 'Safe',
    note: 'Downloaded again when needed.',
    facts: [
      ['What it is', 'Packages that npm downloaded.'],
      [
        'If removed',
        'Downloaded again when needed. Until then npm can’t install without internet.',
      ],
      ['Comes back', 'Yes, as you use it.'],
    ],
  },
  {
    name: 'Cargo packages',
    folder: '~/.cargo/registry',
    size: 930,
    unit: 'MB',
    verdict: 'Safe',
    note: 'Downloaded again on the next build.',
    facts: [
      ['What it is', 'Rust packages that Cargo downloaded.'],
      [
        'If removed',
        'Downloaded again on the next build. Until then you can’t build without internet.',
      ],
      ['Comes back', 'Yes, as you use it.'],
    ],
  },
  {
    name: 'Rust build output',
    folder: '~/dev/old-app/target',
    size: 743,
    unit: 'MB',
    verdict: 'Needs a look',
    note: 'Only you know if you still work on it.',
    facts: [
      ['What it is', 'What Cargo built for this project.'],
      ['Why ask', 'Only you know whether you still work on this project.'],
      ['If removed', 'The next build starts from nothing, which can take a while.'],
    ],
  },
  {
    name: 'Firefox cache',
    folder: '~/.cache/mozilla',
    size: 422,
    unit: 'MB',
    verdict: 'Safe',
    note: 'Websites load slower once.',
    facts: [
      ['What it is', 'Parts of websites you visited.'],
      ['If removed', 'Websites load slower once.'],
      ['Comes back', 'Yes, as you use it.'],
    ],
  },
];

export const needsLook = (item: Item) => item.verdict === 'Needs a look';
export const colorOf = (item: Item) => (needsLook(item) ? AMBER : GREEN);
export const megabytes = ({ size, unit }: Item) => (unit === 'GB' ? size * 1000 : size);
export const formatSize = ({ size, unit }: Item, share = 1) =>
  `${(size * share).toFixed(Number.isInteger(size) ? 0 : 1)} ${unit}`;
