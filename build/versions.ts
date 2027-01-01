import { readFileSync } from 'node:fs';

/** The changelog of purgd. `npm run changelog` gets the latest one. */
const CHANGELOG = 'build/changelog.md';

/** What matters most in each version. Written by hand, as the changelog lists everything. */
const HIGHLIGHTS: Record<string, { title: string; items: string[] }> = {
  '0.3.3': {
    title: 'Calmer scans, faster news.',
    items: [
      'A scan uses about a quarter of your processor',
      'Your other programs stay fast meanwhile',
      'Hear about a new version with your next command',
    ],
  },
  '0.3.2': {
    title: 'The list stays open.',
    items: [
      'Clean something, and go on in the same list',
      'The Trash stays open too',
      'You keep your place, and the numbers fit',
      'What could not go stays, and says why',
      'One line sums it all up when you leave',
    ],
  },
  '0.3.1': {
    title: 'Caches that purgd missed.',
    items: [
      'Finds build output after its project moved',
      'Knows what CMake and Meson built',
      'Finds folders that are marked as a cache',
      'Never takes a project for a Python environment',
      'Checks build output again before it moves',
    ],
  },
  '0.3.0': {
    title: 'Remove an app, and what it leaves.',
    items: [
      'Removes an app, and you choose what goes',
      'Cleans old kernels, logs and snap versions',
      'Finds duplicates, and always keeps one',
      'Finds old versions of Node.js, Codex and more',
      'Tells you about updates, and works with agents',
    ],
  },
  '0.2.6': {
    title: 'A safety fix.',
    items: [
      '13 places that were Safe now need a look',
      'They are never ticked for you any more',
      'JetBrains: Local History stays unless you choose',
      'App logs can hold chats, so you decide',
      'Please update if you have an older version',
    ],
  },
  '0.2.5': {
    title: 'One calm list to look, choose and clean.',
    items: [
      'Shows all that takes space, known or not',
      'Clean right from the scan, without a second one',
      'Open a folder, keep a part, clean the rest',
      'Looks at one folder only, if you like',
      'Says what stays, and why',
    ],
  },
  '0.2.0': {
    title: 'A calmer terminal, a tidier Downloads.',
    items: [
      'Screens change in place, and nothing jumps',
      'Each item says whether it moved, or why not',
      'Finds old installers and copies in Downloads',
      'Explains space that no file accounts for',
      'Commands it suggests are safe to paste',
    ],
  },
  '0.1.1': {
    title: 'Calmer screens, a safer installer.',
    items: [
      'Cancel a clean, and the long list goes away',
      'Narrow windows have a layout of their own',
      'Knows GPT4All, PyTorch and mamba too',
      'Shows how to clear Podman and old logs',
      'Stop the installer, and its download stops too',
    ],
  },
  '0.1.0': {
    title: 'The first release.',
    items: [
      'Shows what takes space, biggest first',
      'Explains each item in plain words',
      'Moves nothing until you say yes',
      'Restores what it moved to the Trash',
      'Knows over 140 places where space goes',
    ],
  },
};

interface Version {
  name: string;
  date: string;
  groups: { title: string; changes: string[] }[];
}

/** The released versions in the changelog, the newest first. */
function parse(changelog: string): Version[] {
  const versions: Version[] = [];
  for (const line of changelog.split('\n')) {
    const release = line.match(/^## \[(\d[^\]]*)\] - (.+)/);
    const title = line.match(/^### (.+)|^\*\*(.+)\*\*$/);
    const version = versions.at(-1);
    if (release) versions.push({ name: release[1], date: release[2], groups: [] });
    else if (title) version?.groups.push({ title: title[1] ?? title[2], changes: [] });
    else if (line.startsWith('- ')) version?.groups.at(-1)?.changes.push(line.slice(2));
  }
  for (const version of versions) {
    version.groups = version.groups.filter(({ changes }) => changes.length > 0);
  }
  return versions;
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const format = (text: string) =>
  escape(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const list = (items: string[]) => items.map((item) => `<li>${item}</li>`).join('');

const longDate = (date: string) =>
  new Date(date).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

function show({ name, date, groups }: Version): string {
  const highlights = HIGHLIGHTS[name];
  if (!highlights) throw new Error(`Write the highlights of ${name} in build/versions.ts.`);
  const count = groups.reduce((sum, { changes }) => sum + changes.length, 0);
  const sections = groups.map(
    ({ title, changes }) =>
      `<section><h3>${title}</h3><ul>${list(changes.map(format))}</ul></section>`,
  );
  return `
    <article class="version" id="v${name}">
      <div class="release">
        <canvas data-number="${name}" role="img" aria-label="${name}"></canvas>
        <div class="release-words">
          <h2>${highlights.title}</h2>
          <p><time datetime="${date}">${longDate(date)}</time></p>
        </div>
      </div>
      <div class="short-list"><ol class="highlights">${list(highlights.items)}</ol></div>
      <button class="all-changes" type="button" aria-expanded="false">All ${count} changes</button>
      <div class="fold"><div class="changes-window"><div class="changes">${sections.join('')}</div></div></div>
    </article>`;
}

export const versions = () => parse(readFileSync(CHANGELOG, 'utf8')).map(show).join('');
