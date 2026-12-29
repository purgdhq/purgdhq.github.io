const logo = (rings: string, needle: string) => `
  <svg aria-hidden="true" width="24" height="24" viewBox="-184 -184 368 368" fill="none">
    <g stroke="${rings}" stroke-width="15"><circle r="176" /><circle r="106" /></g>
    <path d="M0 0 144-101" stroke="${needle}" stroke-width="22" stroke-linecap="round" />
    <circle r="28" fill="${needle}" />
  </svg>`;

const GITHUB_ICON = `
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 16 16" fill="currentColor">
    <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
  </svg>`;

const MENU_ICON = `
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" stroke="currentColor" stroke-width="2" stroke-linecap="round">
    <path d="M3 7h16" /><path d="M3 15h16" />
  </svg>`;

const COMMANDS = [
  { name: 'scan', text: 'See what fills your disk' },
  { name: 'explain', text: 'Know what an item is' },
  { name: 'clean', text: 'Say yes, or no' },
  { name: 'trash', text: 'Bring anything back' },
];

const LINKS = [
  { href: '/#how', name: 'How it works' },
  { href: '/#safety', name: 'Safety' },
  { href: '/docs/', name: 'Docs' },
  { href: '/whats-new/', name: 'What’s new' },
];

/** The bar at the top of every page. */
export function header(path: string): string {
  const isHome = path === '/' || path === '/index.html';
  const link = (href: string, content: string, attributes = '') => {
    const current = path.startsWith(href) && href !== '/' ? ' aria-current="page"' : '';
    // On the front page, links to its own screens glide there.
    return `<a href="${isHome ? href.replace('/#', '#') : href}"${current}${attributes}>${content}</a>`;
  };
  const commands = COMMANDS.map(({ name, text }) => link(`/#${name}`, `<b>${name}</b>${text}`));
  const [howItWorks, ...others] = LINKS.map(({ href, name }) => link(href, name));
  return `
    <nav class="top" aria-label="Main">
      ${link(isHome ? '/#home' : '/', `${isHome ? logo('#46604f', '#22e06b') : logo('currentColor', 'currentColor')}purgd`, ' class="logo"')}
      <div class="nav-links">
        <div class="nav-group">${howItWorks}<div class="submenu">${commands.join('')}</div></div>
        ${others.join('')}
      </div>
      <div class="nav-actions">
        <a class="github" href="https://github.com/purgdhq/purgd" aria-label="purgd on GitHub">${GITHUB_ICON}</a>
        ${link('/#install', 'Install', ' class="nav-install"')}
        <details class="nav-menu">
          <summary aria-label="Menu">${MENU_ICON}</summary>
          <div class="menu">
            ${howItWorks}${others.join('')}
            <a href="https://github.com/purgdhq/purgd">GitHub</a>
          </div>
        </details>
      </div>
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
