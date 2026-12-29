import { defineConfig } from 'vite';
import { sharedParts, startBeforeShowing } from './build/plugin.ts';

export default defineConfig({
  appType: 'mpa',
  plugins: [sharedParts(), startBeforeShowing()],
  build: {
    rolldownOptions: { input: ['index.html', 'docs/index.html', 'whats-new/index.html'] },
  },
});
