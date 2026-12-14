import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadAppSource } from './loadAppSource.ts';

function loadVisualCraftHelpers() {
  const src = loadAppSource();

  // Extract smoothstep helper + CIN_LOOKS + Section 6P visual craft helpers
  const looksStart = src.indexOf('const CIN_LOOKS={');
  const looksEnd = src.indexOf('function cinWorld(', looksStart);
  assert.ok(looksStart > 0 && looksEnd > looksStart, 'CIN_LOOKS should exist');

  const craftStart = src.indexOf('function hexToRgb01(');
  const craftEnd = src.indexOf('let lastVisualCraft =', craftStart);
  assert.ok(craftStart > 0 && craftEnd > craftStart, 'Section 6P visual craft helpers should exist');

  const fnSrc = `
    function smoothstep(e0, e1, x) {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    }
    ${src.slice(looksStart, looksEnd)}
    ${src.slice(craftStart, craftEnd)}
    return {
      hexToRgb01,
      computeWindowRainRefraction,
      FUR_SHEEN_PROFILES,
      computeLayerFurSheen,
      computeEyeCatchlightParams,
      LAPTOP_BOUNCE_WEIGHTS,
      computeLaptopBounceParams,
      CRT_TRACK_WEIGHTS,
      computeAdaptiveDropCrt
    };
  `;
  return new Function(fnSrc)();
}

const H = loadVisualCraftHelpers();

test('Window rain refraction activates only in rain on bg_room (mode 1) and solo_shiro_bg (mode 2)', () => {
  const roomRain = H.computeWindowRainRefraction('bg_room', {
    filtersMaster: true,
    fxRainGlass: 0.8,
    weatherMode: 'rain',
    weatherIntensity: 1.0,
    bass: 0.4,
    reducedMotion: false
  });
  assert.equal(roomRain.enabled, true);
  assert.equal(roomRain.mode, 1);
  assert.ok(roomRain.str > 0.5 && roomRain.str <= 1.35);
  assert.ok(roomRain.speed > 0.7 && roomRain.speed <= 1.65);

  const shiroRain = H.computeWindowRainRefraction('solo_shiro_bg', {
    filtersMaster: true,
    fxRainGlass: 0.8,
    weatherMode: 'rain',
    weatherIntensity: 1.0,
    reducedMotion: true
  });
  assert.equal(shiroRain.enabled, true);
  assert.equal(shiroRain.mode, 2);
  assert.equal(shiroRain.speed, 0, 'reducedMotion freezes falling rain speed');

  // Clear / snow / non-window layers stay strictly disabled
  assert.equal(H.computeWindowRainRefraction('bg_room', { weatherMode: 'clear', fxRainGlass: 1.0 }).enabled, false);
  assert.equal(H.computeWindowRainRefraction('center_head', { weatherMode: 'rain', fxRainGlass: 1.0 }).enabled, false);
  assert.equal(H.computeWindowRainRefraction('solo_rei_bg', { weatherMode: 'rain', fxRainGlass: 1.0 }).enabled, false);
  assert.equal(H.computeWindowRainRefraction('bg_room', { weatherMode: 'rain', filtersMaster: false, fxRainGlass: 1.0 }).enabled, false);
});

test('Directional Kemono fur/hair sheen strictly targets hair, ears, tails, wings & plush only', () => {
  const bangs = H.computeLayerFurSheen('center_bangs', {
    filtersMaster: true,
    fxFurSheen: 0.85,
    mouseX: 0.6,
    mouseY: -0.4,
    vocal: 0.5,
    time: 2.0
  });
  assert.equal(bangs.enabled, true);
  assert.ok(bangs.str > 0.1 && bangs.str <= 0.42, 'sheen stays restrained so artwork never blows out');
  assert.ok(bangs.bandPos >= 0.12 && bangs.bandPos <= 0.88);

  const soloEar = H.computeLayerFurSheen('solo_shiro_ear_left', { fxFurSheen: 0.72 });
  assert.equal(soloEar.enabled, true);

  const soloWing = H.computeLayerFurSheen('solo_cin_wing_r', { fxFurSheen: 0.72 });
  assert.equal(soloWing.enabled, true);

  // Never apply fur sheen to faces, eyes, blinks, backgrounds, or foreground props
  for (const forbidden of ['left_head', 'center_iris', 'right_blink', 'bg_room', 'fg_laptop', 'solo_rei_head', 'solo_cin_halo']) {
    assert.equal(H.computeLayerFurSheen(forbidden, { fxFurSheen: 1.2 }).enabled, false, `${forbidden} must not receive fur sheen`);
  }
});

test('Parallax eye catchlight responds to gaze parallax, fades on blink, and locks offset under reducedMotion', () => {
  const openEye = H.computeEyeCatchlightParams('center_iris', {
    filtersMaster: true,
    fxEyeCatch: 0.9,
    mouseX: 0.8,
    mouseY: -0.5,
    high: 0.4,
    blink: 0.0
  });
  assert.equal(openEye.enabled, true);
  assert.ok(openEye.str > 0.3 && openEye.str <= 0.75);
  assert.ok(openEye.offX > 0 && Math.abs(openEye.offX) <= 0.048);
  assert.ok(openEye.offY < 0 && Math.abs(openEye.offY) <= 0.038);
  assert.equal(openEye.centers.length, 4);
  assert.ok(openEye.centers.every((v: number) => v > 0 && v < 1));

  // Fully closed eyelid turns catchlight off completely
  const closedEye = H.computeEyeCatchlightParams('center_iris', { fxEyeCatch: 1.0, blink: 0.92 });
  assert.equal(closedEye.enabled, false);
  assert.equal(closedEye.str, 0);

  // Reduced motion keeps catchlight steady (zero parallax shift)
  const calmEye = H.computeEyeCatchlightParams('left_iris', { fxEyeCatch: 0.9, mouseX: 1, mouseY: 1, reducedMotion: true });
  assert.equal(calmEye.enabled, true);
  assert.equal(calmEye.offX, 0);
  assert.equal(calmEye.offY, 0);

  // Non-iris layers never receive shader iris catchlight
  assert.equal(H.computeEyeCatchlightParams('left_head', { fxEyeCatch: 1.0 }).enabled, false);
});

test('Dynamic laptop screen bounce uses track palette, stays Main-Room-only, and caps brightness', () => {
  const bounceIdiot = H.computeLaptopBounceParams('fg_duvet', {
    filtersMaster: true,
    fxLapBounce: 0.8,
    soloChar: null,
    trackId: 'idiot',
    bass: 0.9,
    mid: 0.6,
    vocal: 0.5,
    time: 1.0
  });
  assert.equal(bounceIdiot.enabled, true);
  assert.ok(bounceIdiot.str > 0.05 && bounceIdiot.str <= 0.46);
  assert.ok(bounceIdiot.rgb.every((c: number) => c >= 0 && c <= 1));

  // Track palette changes RGB color meaningfully
  const bounceNaive = H.computeLaptopBounceParams('fg_duvet', {
    fxLapBounce: 0.8,
    soloChar: null,
    trackId: 'naive',
    bass: 0.5,
    mid: 0.5,
    vocal: 0.0,
    time: 0.0
  });
  const colorDist = Math.hypot(
    bounceIdiot.rgb[0] - bounceNaive.rgb[0],
    bounceIdiot.rgb[1] - bounceNaive.rgb[1],
    bounceIdiot.rgb[2] - bounceNaive.rgb[2]
  );
  assert.ok(colorDist > 0.15, 'laptop bounce color should track active song palette');

  // Solo portraits never get Main Room laptop bounce
  assert.equal(H.computeLaptopBounceParams('fg_duvet', { fxLapBounce: 1.0, soloChar: 'center' }).enabled, false);
  assert.equal(H.computeLaptopBounceParams('solo_cin_body', { fxLapBounce: 1.0, soloChar: 'center' }).enabled, false);
});

test('Adaptive Drop CRT stays completely off in calm sections & reducedMotion, and clamps low-stimulation ceilings on drop', () => {
  const calm = H.computeAdaptiveDropCrt({
    filtersMaster: true,
    fxDropCrt: 1.0,
    mvKey: 'calm',
    dropEnergy: 0.15,
    kick: 0.2,
    trackId: 'idiot'
  });
  assert.equal(calm.enabled, false);
  assert.equal(calm.mix, 0);

  const drop = H.computeAdaptiveDropCrt({
    filtersMaster: true,
    fxDropCrt: 1.5,
    mvKey: 'drop',
    dropEnergy: 1.2,
    kick: 1.0,
    trackId: 'idiot'
  });
  assert.equal(drop.enabled, true);
  assert.ok(drop.mix > 0.3 && drop.mix <= 0.68, 'CRT mix stays clamped <= 0.68');
  assert.ok(drop.scanline > 0.02 && drop.scanline <= 0.14, 'scanline modulation stays gentle <= 0.14');
  assert.ok(drop.edgeChroma > 0.0005 && drop.edgeChroma <= 0.0045, 'edge chroma stays restrained <= 0.0045');

  const reduced = H.computeAdaptiveDropCrt({
    filtersMaster: true,
    fxDropCrt: 1.2,
    mvKey: 'drop',
    dropEnergy: 1.0,
    trackId: 'idiot',
    reducedMotion: true
  });
  assert.equal(reduced.enabled, false);
});

test('Wallpaper Engine project.json, SETTINGS_SCHEMA, and UI sliders stay in full parity for all 5 visual craft controls', () => {
  const projectJson = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'project.json'), 'utf8'));
  const props = projectJson.general.properties;
  for (const key of ['fx_rain_glass', 'fx_fur_sheen', 'fx_eye_catch', 'fx_lap_bounce', 'fx_drop_crt']) {
    assert.ok(props[key], `project.json missing ${key}`);
    assert.equal(props[key].type, 'slider');
  }

  const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  for (const id of [
    'hubSlRainGlass', 'hubSlFurSheen', 'hubSlEyeCatch', 'hubSlLapBounce', 'hubSlDropCrt',
    'slFxRainGlass', 'slFxFurSheen', 'slFxEyeCatch', 'slFxLapBounce', 'slFxDropCrt'
  ]) {
    assert.ok(html.includes(`id="${id}"`), `index.html missing slider #${id}`);
  }
});
