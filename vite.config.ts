import { defineConfig } from 'vite';
import { readingPages } from './build/plugin.ts';

export default defineConfig({
  appType: 'mpa',
  plugins: [readingPages()],
  build: {
    rolldownOptions: { input: ['index.html', 'docs/index.html', 'whats-new/index.html'] },
  },
});
