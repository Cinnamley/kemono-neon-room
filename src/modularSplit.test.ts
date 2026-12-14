import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const rawHtml = fs.readFileSync(path.resolve(root, 'index.html'), 'utf8');

test('index.html stays compact and uses Wallpaper Engine file://-safe classic scripts & stylesheet', () => {
  const lineCount = rawHtml.split('\n').length;
  assert.ok(lineCount < 1200, `Expected compact index.html (<1200 lines), got ${lineCount}`);
  assert.equal(/<script[^>]+type=["']module["']/i.test(rawHtml), false, 'Must not use type="module" (blocked by CORS on Wallpaper Engine file://)');
  assert.equal(/<script[^>]+crossorigin/i.test(rawHtml), false, 'Classic scripts must not use crossorigin');
  assert.equal(/<link[^>]+href="styles\.css"/i.test(rawHtml), true, 'index.html must link styles.css');

  const pj = JSON.parse(fs.readFileSync(path.resolve(root, 'project.json'), 'utf8'));
  assert.equal(pj.file, 'index.html', 'project.json must point to index.html');
});

test('Every linked stylesheet and classic JS module uses relative paths, exists on disk, and parses cleanly', () => {
  const styleMatches = [...rawHtml.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"/g)].map(m => m[1]);
  assert.ok(styleMatches.length >= 1, 'Expected at least one local stylesheet');
  for (const href of styleMatches) {
    assert.ok(!href.startsWith('/'), `Stylesheet href must be relative for file://, got ${href}`);
    const full = path.resolve(root, href);
    assert.ok(fs.existsSync(full), `Missing stylesheet file: ${href}`);
    assert.ok(fs.readFileSync(full, 'utf8').length > 1000, `Stylesheet ${href} looks unexpectedly empty`);
  }

  const scriptMatches = [...rawHtml.matchAll(/<script\s+src="([^"]+)"><\/script>/g)].map(m => m[1]);
  assert.equal(scriptMatches.length, 12, `Expected 12 ordered JS modules, got ${scriptMatches.length}`);

  const seen = new Set<string>();
  for (const src of scriptMatches) {
    assert.ok(!src.startsWith('/'), `Script src must be relative for file://, got ${src}`);
    assert.ok(!seen.has(src), `Duplicate script reference: ${src}`);
    seen.add(src);
    const full = path.resolve(root, src);
    assert.ok(fs.existsSync(full), `Missing JS module: ${src}`);
    const code = fs.readFileSync(full, 'utf8');
    assert.doesNotThrow(() => new vm.Script(code, { filename: src }), `Syntax error in ${src}`);
  }
});

test('Wallpaper Engine property & audio listeners remain registered in split modules', () => {
  const audioWe = fs.readFileSync(path.resolve(root, 'js/02-audio-and-we.js'), 'utf8');
  assert.ok(audioWe.includes('window.wallpaperPropertyListener'), 'Missing window.wallpaperPropertyListener');
  assert.ok(audioWe.includes('window.wallpaperRegisterAudioListener'), 'Missing wallpaperRegisterAudioListener');
  assert.ok(audioWe.includes('window.wallpaperRegisterMediaPropertiesListener'), 'Missing wallpaperRegisterMediaPropertiesListener');
});
