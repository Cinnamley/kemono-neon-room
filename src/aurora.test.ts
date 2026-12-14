import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { loadAppSource } from './loadAppSource.ts';

const html = loadAppSource();
function section(start: string, end: string) {
  const i = html.indexOf(start);
  const j = html.indexOf(end, i);
  assert.ok(i >= 0 && j > i, start);
  return html.slice(i,j);
}

const { createAuroraState, advanceAurora, presets, save, restore } = vm.runInNewContext([
  section('function createAuroraState()', 'const aurora = createAuroraState()'),
  section('const FX_PRESETS = {', 'const cfg = {'),
  section('const SETTINGS_SCHEMA = {', 'const CIRCADIAN_STOPS = ['),
  '({createAuroraState, advanceAurora, presets:FX_PRESETS, save:serializeUserSettings, restore:deserializeUserSettings})'
].join('\n'));

const music = {enabled:true, amount:1, particles:true, bass:.8, kick:.6, air:.55};

test('Aurora follows bass and treble independently and bounds trail memory across frame rates', () => {
  for (const fps of [24,60,144]) {
    const state = createAuroraState();
    advanceAurora(state,1/fps,{...music,air:0});
    assert.ok(state.bass > 0 && state.bass < 1);
    assert.equal(state.air,0);
    const time = state.phase;
    for (let i=0;i<fps*6;i++) advanceAurora(state,1/fps,music);
    assert.ok(state.phase > time+6);
    assert.ok(Math.abs(state.air-.55)<.001);
    assert.deepEqual([...new Set(state.flights.map((f: {tier:number}) => f.tier))].sort(), [0,1,2]);
    for (const f of state.flights) {
      assert.equal(f.trail.length,22);
      assert.ok(f.u>=0 && f.u<=1 && f.v>=0 && f.v<=1);
    }
    for (let i=0;i<fps*3;i++) advanceAurora(state,1/fps,{...music,bass:0,kick:0,air:0});
    assert.ok(state.bass<.001 && state.air<.001);
  }
});

test('Only the blue butterfly follows the pointer, and reduced motion freezes paths and removes trails', () => {
  const follow = createAuroraState(), free = createAuroraState();
  for (let i=0;i<120;i++) {
    advanceAurora(follow,.016,{...music,pointer:[.1,.25]});
    advanceAurora(free,.016,music);
  }
  assert.ok(Math.hypot(follow.flights[0].u-.1,follow.flights[0].v-.25)<.09);
  assert.deepEqual(follow.flights.slice(1),free.flights.slice(1));
  advanceAurora(follow,.016,{...music,reduced:true});
  const still = JSON.stringify(follow.flights);
  const phase = follow.phase;
  advanceAurora(follow,.016,{...music,reduced:true,pointer:[1,1]});
  assert.equal(follow.phase,phase);
  assert.equal(JSON.stringify(follow.flights),still);
  for (const f of follow.flights) assert.equal(f.trail.length,0);
});

test('Disabling particles keeps sky lighting, disabling the effect suspends all flight', () => {
  const state = createAuroraState();
  advanceAurora(state,.02,music);
  advanceAurora(state,.02,{...music,particles:false,amount:.4});
  assert.equal(state.mix,.4);
  assert.equal(state.particles,false);
  const time = state.phase;
  for (const override of [{enabled:false},{amount:0}]) {
    advanceAurora(state,.02,{...music,...override});
    assert.equal(state.mix,0);
    assert.equal(state.phase,time);
    assert.equal(state.particles,false);
  }
});

test('Aurora can be selected in both panels and matches Wallpaper Engine defaults', () => {
  const props = JSON.parse(fs.readFileSync('project.json','utf8')).general.properties;
  assert.equal(html.match(/data-fxpreset="aurora"/g)?.length,2);
  for (const [key,value] of Object.entries(presets.aurora)) {
    const weKey = key.replace(/[A-Z]/g,m=>'_'+m.toLowerCase());
    assert.equal(props[weKey].value,value,weKey);
  }
  for (const key of ['night','clean','cinematic','sketch','breakcore']) {
    assert.equal(presets[key].fxAurora,0);
    assert.equal(restore(save({}, {activeFxPreset:key}), {fxAurora:1}).cfg.fxAurora,0);
  }
  const restored = restore(save({fxAurora:.65},{activeFxPreset:'aurora'}), {});
  assert.equal(restored.activeFxPreset,'aurora');
  assert.equal(restored.cfg.fxAurora,.65);
  assert.equal(restore(save({fxAurora:42}), {}).cfg.fxAurora,1);
});
