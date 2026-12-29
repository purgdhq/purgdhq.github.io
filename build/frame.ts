const LOGO = `
  <svg aria-hidden="true" width="24" height="24" viewBox="-184 -184 368 368" fill="none" stroke="currentColor">
    <g stroke-width="15"><circle r="176" /><circle r="106" /></g>
    <path d="M0 0 144-101" stroke-width="22" stroke-linecap="round" />
    <circle r="28" fill="currentColor" stroke="none" />
  </svg>`;

const PAGES = [
  { href: '/docs/', name: 'Docs' },
  { href: '/whats-new/', name: 'What’s new' },
];

export function header(path: string): string {
  const links = PAGES.map(({ href, name }) => {
    const current = path.startsWith(href) ? ' aria-current="page"' : '';
    return `<a href="${href}"${current}>${name}</a>`;
  });
  return `
    <nav class="top" aria-label="Main">
      <a class="logo" href="/">${LOGO}purgd</a>
      <div class="pages">${links.join('')}</div>
      <a class="install" href="/#install">Install</a>
    </nav>`;
}

export const footer = `
  <footer>
    <span>Free and open source, GPL-3.0</span>
    <nav aria-label="More">
      <a href="https://github.com/purgdhq/purgd">GitHub</a>
      <a href="https://github.com/purgdhq/purgd/blob/main/docs/ROADMAP.md">Roadmap</a>
      <a href="https://github.com/purgdhq/purgd/issues/new/choose">Report a problem</a>
    </nav>
  </footer>`;
