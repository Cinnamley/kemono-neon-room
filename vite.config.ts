import {cpSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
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
        // Local Chromium file origins can taint textures. Embed the layer images
        // for offline WebGL without changing browser security settings.
        const textures: Record<string, string> = {};
        for (const folder of ['assets', 'assets/cin']) {
          for (const file of readdirSync(folder).filter(f => f.endsWith('.webp'))) {
            const path = folder + '/' + file;
            textures[path] = 'data:image/webp;base64,' + readFileSync(path).toString('base64');
          }
        }
        const renderer = resolve(dir, 'js/05-webgl-and-cin.js');
        writeFileSync(renderer, readFileSync(renderer, 'utf8').replace(
          '/* LOCAL_TEXTURES */ {}', () => JSON.stringify(textures)));
        cpSync('project.json', resolve(dir, 'project.json'));
        for (const name of ['LivelyInfo.json','LivelyProperties.json']) cpSync(name, resolve(dir, name));
        cpSync('preview.jpg', resolve(dir, 'preview.jpg'));
      }
    },
  }],
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
