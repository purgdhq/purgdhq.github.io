import { defineConfig } from '@playwright/test';

const laptop = { viewport: { width: 1440, height: 900 } };
const phone = { viewport: { width: 402, height: 702 }, isMobile: true, hasTouch: true };
const url = 'http://localhost:4180';

/** The tests open the finished site, as visitors get it. */
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  use: { baseURL: url },
  projects: [
    { name: 'laptop', use: { browserName: 'chromium', ...laptop } },
    { name: 'phone', use: { browserName: 'chromium', ...phone } },
    { name: 'firefox', use: { browserName: 'firefox', ...laptop } },
  ],
  webServer: { command: 'npm run build && npm run preview -- --port 4180 --strictPort', url },
});
