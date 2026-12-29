const LOGO = `
  <svg aria-hidden="true" width="24" height="24" viewBox="-184 -184 368 368" fill="none">
    <g class="logo-rings" stroke-width="15"><circle r="176" /><circle r="106" /></g>
    <path d="M0 0 144-101" stroke="currentColor" stroke-width="22" stroke-linecap="round" />
    <circle r="28" fill="currentColor" />
  </svg>`;

const GITHUB_ICON = `
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 16 16" fill="currentColor">
    <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
  </svg>`;

const MENU_ICON = `
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" stroke="currentColor" stroke-width="2" stroke-linecap="round">
    <path d="M3 7h16" /><path d="M3 15h16" />
  </svg>`;

const ARROW_UP_ICON = `
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 15V3M4 8l5-5 5 5" />
  </svg>`;

/** Where the shared links lead: on the front page to its screens, and elsewhere to the answers in the docs, so that nobody lands in the middle of the front page. */
const PLACES = {
  how: '/docs/#first-clean',
  safety: '/docs/#never',
  install: '/docs/#install',
  scan: '/docs/#first-clean',
  explain: '/docs/#first-clean',
  clean: '/docs/#first-clean',
  trash: '/docs/#bring-back',
};
type Place = keyof typeof PLACES;

const COMMANDS: { name: Place; text: string }[] = [
  { name: 'scan', text: 'See what fills your disk' },
  { name: 'explain', text: 'Know what an item is' },
  { name: 'clean', text: 'Say yes, or no' },
  { name: 'trash', text: 'Bring anything back' },
];

const isFrontPage = (path: string) => path === '/' || path === '/index.html';

const placeOn = (path: string) => (name: Place) =>
  isFrontPage(path) ? `#${name}` : PLACES[name].replace(path.replace('index.html', ''), '');

/** The bar at the top of every page, and the button that leads back up. */
export function header(path: string): string {
  const place = placeOn(path);
  const page = (href: string, name: string) =>
    `<a href="${href}"${path.startsWith(href) ? ' aria-current="page"' : ''}>${name}</a>`;
  const commands = COMMANDS.map(
    ({ name, text }) => `<a href="${place(name)}"><b>${name}</b>${text}</a>`,
  );
  const howItWorks = `<a href="${place('how')}">How it works</a>`;
  const others = `
    <a href="${place('safety')}">Safety</a>
    ${page('/docs/', 'Docs')}
    ${page('/whats-new/', 'What’s new')}`;
  return `
    <nav class="top" aria-label="Main">
      <a class="logo" href="${isFrontPage(path) ? '#home' : '/'}">${LOGO}purgd</a>
      <div class="nav-links">
        <div class="nav-group">${howItWorks}<div class="submenu">${commands.join('')}</div></div>
        ${others}
      </div>
      <div class="nav-actions">
        <a class="github" href="https://github.com/purgdhq/purgd" aria-label="purgd on GitHub">${GITHUB_ICON}</a>
        <a class="nav-install" href="${place('install')}">Install</a>
        <details class="nav-menu">
          <summary aria-label="Menu">${MENU_ICON}</summary>
          <div class="menu">
            ${howItWorks}${others}
            <a href="https://github.com/purgdhq/purgd">GitHub</a>
          </div>
        </details>
      </div>
    </nav>
    <a class="to-top" href="${isFrontPage(path) ? '#home' : '#top'}" aria-label="Back to the top">${ARROW_UP_ICON}</a>`;
}

export function footer(path: string): string {
  const place = placeOn(path);
  return `
    <footer class="screen chapter footer" id="footer" tabindex="-1">
      <div class="inner">
        <h2 class="title">
          <span class="line"><span class="words">The disk cleaner</span></span>
          <span class="line"><span class="words">that explains first.</span></span>
        </h2>
        <nav class="footer-links" aria-label="More">
          <div>
            <h3>purgd</h3>
            <ul>
              <li><a href="${place('how')}">How it works</a></li>
              <li><a href="${place('safety')}">Safety</a></li>
              <li><a href="${place('install')}">Install</a></li>
            </ul>
          </div>
          <div>
            <h3>Read</h3>
            <ul>
              <li><a href="/docs/">Docs</a></li>
              <li>
                <a href="/whats-new/">What’s new</a>
              </li>
              <li>
                <a href="https://github.com/purgdhq/purgd/blob/main/docs/ROADMAP.md">Roadmap</a>
              </li>
            </ul>
          </div>
          <div>
            <h3>Project</h3>
            <ul>
              <li><a href="https://github.com/purgdhq/purgd">GitHub</a></li>
              <li>
                <a href="https://github.com/purgdhq/purgd/issues/new/choose">Report a problem</a>
              </li>
              <li><a href="https://github.com/purgdhq/purgd/blob/main/LICENSE">License</a></li>
            </ul>
          </div>
        </nav>
        <canvas role="img" aria-label="purgd, in giant letters made of small ones"></canvas>
        <p class="footer-license">Free and open source, GPL-3.0</p>
        <p class="footer-made">Made for Linux</p>
      </div>
    </footer>`;
}
