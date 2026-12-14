import {cpSync} from 'node:fs';
import {resolve} from 'node:path';
import {defineConfig} from 'vite';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'wallpaper-assets',
    apply: 'build',
    writeBundle({dir}) {
      // The wallpaper resolves tracks and layer names at runtime.
      if (dir) cpSync('assets', resolve(dir, 'assets'), {recursive: true});
    },
  }],
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
