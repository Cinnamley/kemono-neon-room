import {cpSync} from 'node:fs';
import {resolve} from 'node:path';
import {defineConfig} from 'vite';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'wallpaper-assets',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(/<link rel="stylesheet" crossorigin /g, '<link rel="stylesheet" ');
    },
    writeBundle({dir}) {
      // The wallpaper resolves tracks, layer assets, and classic JS modules at runtime.
      if (dir) {
        cpSync('assets', resolve(dir, 'assets'), {recursive: true});
        cpSync('js', resolve(dir, 'js'), {recursive: true});
        cpSync('project.json', resolve(dir, 'project.json'));
        cpSync('preview.jpg', resolve(dir, 'preview.jpg'));
      }
    },
  }],
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
