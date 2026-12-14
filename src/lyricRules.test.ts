import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { loadAppSource } from './loadAppSource.ts';

function loadLyricHelpersFromIndexHtml() {
  const html = loadAppSource();
  const startMarker = 'function parseTimestampTag(m, s, frac)';
  const endMarker = 'function clearLyricsForTrackChange(statusMsg)';
  const sIdx = html.indexOf(startMarker);
  const eIdx = html.indexOf(endMarker);
  assert.ok(sIdx !== -1 && eIdx > sIdx, 'Could not find lyric parser & layout helpers in index.html');

  const spanMarker = 'function computeVisibleCanvasSpan(W, H, planeScale)';
  const spanEndMarker = 'function renderLyricTextureCanvas(';
  const spStart = html.indexOf(spanMarker);
  const spEnd = html.indexOf(spanEndMarker);
  assert.ok(spStart !== -1 && spEnd > spStart, 'Could not find computeVisibleCanvasSpan in index.html');

  const holdMarker = 'function computeHoldCameraOffset(focus, progress, baseScale)';
  const holdEndMarker = 'function getLayerGroup(id)';
  const hStart = html.indexOf(holdMarker);
  const hEnd = html.indexOf(holdEndMarker);
  assert.ok(hStart !== -1 && hEnd > hStart, 'Could not find computeHoldCameraOffset in index.html');

  const smtcMarker = 'function computeInterpolatedWeMediaTime(state, nowMs)';
  const smtcEndMarker = 'const weMedia = {';
  const smStart = html.indexOf(smtcMarker);
  const smEnd = html.indexOf(smtcEndMarker);
  assert.ok(smStart !== -1 && smEnd > smStart, 'Could not find YouTube/SMTC helpers in index.html');

  const blinkMarker = 'const EYE_RIG = {';
  const blinkEndMarker = 'const blinkState = {';
  const blStart = html.indexOf(blinkMarker);
  const blEnd = html.indexOf(blinkEndMarker);
  assert.ok(blStart !== -1 && blEnd > blStart, 'Could not find Live2D eye blink helpers in index.html');

  const sampleMarker = 'const SAMPLE_GRRR_LRC =';
  const sampleEndMarker = 'const lyricState = {';
  const sampStart = html.indexOf(sampleMarker);
  const sampEnd = html.indexOf(sampleEndMarker);
  assert.ok(sampStart !== -1 && sampEnd > sampStart, 'Could not find built-in sample tracks in index.html');

  const snippet = `
    const ASPECT = 16 / 9;
    const cfg = { filtersMaster: true, fxFisheye: 0.55 };
    ${html.slice(sampStart, sampEnd)}
    ${html.slice(sIdx, eIdx)}
    ${html.slice(spStart, spEnd)}
    ${html.slice(hStart, hEnd)}
    ${html.slice(smStart, smEnd)}
    ${html.slice(blStart, blEnd)}
    module.exports = { SAMPLE_NAIVE_YAML, SAMPLE_PUPSTAR_YAML, SAMPLE_LIVELEARN_YAML, BUILTIN_TRACKS, cleanUploadedAudioFilename, matchBuiltinTrackByTitle, parseEnhancedLrc, buildLyricChunks, shouldRunSampleIdleDemo, isShortBackgroundChunk, assignChunkLayouts, RANDOM_LYRIC_ZONES, SOLO_LYRIC_LAYOUTS, resolveSoloLyricPlacement, classifySpecialWordEffect, computeCensorMosaicState, computeVisibleCanvasSpan, computeHoldCameraOffset, computeWordCameraCue, clampLayerTransformForEdges, resolveCharacterClickAction, resolveHubFocusChar, computeHoldIntroPhase, resolveCharacterIntroMotif, parseTrackMetadata, computeInterpolatedWeMediaTime, applyWeMediaTimelineEvent, cleanMediaQueryForLrclib, tokenizeLyricText, estimateWordWeight, computeWordSpans, shouldMergeAdjacentLrcLine, buildWallpaperCinQueryPairs, evaluateLyricCandidate, isGoodLyricCandidate, computeLrcDecoyPenalty, rankLyricCandidates, parseLrclibYamlLyricsfile, parseNeteaseYrcToLrc, parseKugouKrcToLrc, EYE_RIG, computeBlinkEnvelope, computeBlinkBlend, deformEyeSocketNarrowing, deformIrisBlinkAndGaze, deformBlinkLidSettle, computeLidFollow, computePettingEyeClose, clampGazeOffset, combineBlinkAndExpression, computeUnifiedBreeze, computeHeadNeckTilt, computePlushSquish, hitTestForegroundProp, computeWindowLightIntensity, computeBgLyricEyeGlow, computeBgLyricNeonGlow, projectNdcThroughFisheye, stepAdaptiveAudioEngine, createMusicDirectorState, stepMusicSectionDirector, computeDropShowVisuals, serializeUserSettings, deserializeUserSettings, computeCircadianAtmosphere, createWindowWeatherState, stepWindowWeather, formatAmbientClockLabel, createBpmTrackerState, stepBpmTracker, computeStereoCharacterGroove, resolveLyricDepthSeparation, computeRealStereoPan, computeFilmicBloomParams, createSocialBondState, stepCharacterSocialBond, resolveWindowPropTap, cycleEnumOption, computeWordKineticState, resolveLyricPalette, computeWhisperTypographyDrift, CINEMA_SHOT_PRESETS, CINEMA_SHOT_ORDER, extractSpectrum24, createSpectrumTriggerState, stepSpectrumTriggerEngine, softClampSymmetric, softFloorZero, createCinemaDirectorState, stepCinemaDirector, computeSketchShaderMix, createCameraMotionBlurState, stepCameraMotionBlur, CINEMA_LOOKS, getCinemaLookProfile, computeCinematicPipelineParams, computeAnamorphicBokehOrbs, extractEmbeddedAudioCover, createTrackIntroState, triggerTrackIntro, stepTrackIntro, VERSE_ENVIRONMENTS, createVerseEnvironmentState, resetVerseEnvironmentState, cycleVerseEnvironment, stepVerseEnvironmentDirector, blendAtmosphereWithVerse, STRUCTURE_SECTION_META, extractAudioBandEnvelopesFromPcm, analyzeSongStructureFromEnvelopes, parseExternalStructureJson, lookupStructureAtTime, computeAmbientMixTargets, createCompanionLifeState, stepCompanionLifeState, DOF_FOCUS_MODES, DOF_TIER_PRESETS, getLayerOpticalDepth, createOpticalDofState, resolveOpticalFocusTarget, computeLayerOpticalDof, computeLayerDofUvRadius, stepOpticalDofState, RIM_LIGHT_DIRS, getLayerRimProfile, computeRimDirectionalWeight, computeSceneRimLights, computeLayerRimUniforms, ATMOS_DEPTH_TIERS, getLayerGoboWeight, evaluateWindowGoboAt, createDepthAtmosState, stepDepthAtmosState, computeLayerGoboUniforms, cfg };
  `;
  const ctx: Record<string, unknown> = { module: { exports: {} }, Math, Intl, Date };
  vm.runInNewContext(snippet, ctx);
  return (ctx.module as { exports: any }).exports;
}

const helpers = loadLyricHelpersFromIndexHtml();

function makeChunk(text: string) {
  const words = text.split(/\s+/).filter(Boolean).map((w, i) => ({
    text: w,
    start: i * 0.3,
    end: (i + 1) * 0.3,
  }));
  return { text, words, start: 0, end: Math.max(0.5, words.length * 0.3) };
}

test('short chunks route exclusively to background slot 0', () => {
  const shortSamples = [
    'Spellcaster,',
    'Necromancer,',
    '6 6 6,',
    'run,',
    'fun!',
    'at all!',
    'this is!',
    'Do I',
    'I am!',
    'and crawl!',
  ];
  for (const txt of shortSamples) {
    assert.equal(
      helpers.isShortBackgroundChunk(makeChunk(txt)),
      true,
      `Expected "${txt}" to be classified as short background chunk`,
    );
  }
});

test('longer phrases do NOT use background slot 0 and are randomized across slots 1-3', () => {
  const longSamples = [
    'Fuck you bastard,',
    "What's the password?",
    'Your brain will',
    'get plastered',
    "I'm your master,",
    'So move faster,',
    'million better',
    'suck my dick?',
  ];

  const chunks = longSamples.map(makeChunk);
  let seed = 42;
  const seededRng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  helpers.assignChunkLayouts(chunks, seededRng);

  const seenSlots = new Set<number>();
  const seenZones = new Set<string>();
  for (let i = 0; i < chunks.length; i++) {
    const layout = (chunks[i] as any).layout;
    assert.equal(layout.isShortBg, false, `Expected "${longSamples[i]}" to NOT be short BG`);
    assert.ok([1, 2, 3].includes(layout.slot), `Slot must be in [1,2,3], got ${layout.slot}`);
    assert.ok(layout.x >= 0.16 && layout.x <= 0.84, `x out of bounds: ${layout.x}`);
    assert.ok(layout.y >= 0.14 && layout.y <= 0.76, `y out of bounds: ${layout.y}`);
    if (i > 0) {
      assert.notEqual(layout.slot, (chunks[i - 1] as any).layout.slot, 'Consecutive long chunks should vary depth slot');
    }
    seenSlots.add(layout.slot);
    seenZones.add(layout.zoneId);
  }

  assert.ok(seenSlots.size >= 2, 'Should distribute across multiple depth slots');
  assert.ok(seenZones.size >= 3, 'Should distribute across multiple random zones');
});

test('mixed lyric sequence assigns slot 0 to short chunks and random slots 1-3 to remaining chunks', () => {
  const mixed = [
    makeChunk('Fuck you bastard,'),
    makeChunk('Spellcaster,'),
    makeChunk("What's the password?"),
    makeChunk('6 6 6,'),
    makeChunk('get plastered'),
    makeChunk('run,'),
  ];
  helpers.assignChunkLayouts(mixed, () => 0.37);

  assert.equal((mixed[1] as any).layout.slot, 0);
  assert.equal((mixed[3] as any).layout.slot, 0);
  assert.equal((mixed[5] as any).layout.slot, 0);
  assert.ok([1, 2, 3].includes((mixed[0] as any).layout.slot));
  assert.ok([1, 2, 3].includes((mixed[2] as any).layout.slot));
  assert.ok([1, 2, 3].includes((mixed[4] as any).layout.slot));
});

test('background visible canvas span accounts for bgScale and fisheye for full-frame height fit', () => {
  helpers.cfg.filtersMaster = true;
  helpers.cfg.fxFisheye = 0.55;
  const withFish = helpers.computeVisibleCanvasSpan(1600, 900, 1.115);
  assert.ok(withFish.visibleH > 650 && withFish.visibleH < 760, `Unexpected visibleH with fisheye: ${withFish.visibleH}`);
  assert.ok(withFish.visibleW > 1250 && withFish.visibleW < 1450, `Unexpected visibleW with fisheye: ${withFish.visibleW}`);

  helpers.cfg.fxFisheye = 0;
  const noFish = helpers.computeVisibleCanvasSpan(1600, 900, 1.115);
  assert.ok(Math.abs(noFish.visibleH - 900 / 1.115) < 0.5, 'Without fisheye, visibleH should equal H / bgScale');
});

test('computeHoldCameraOffset returns zero at rest and stays within safe room bounds on focus', () => {
  const idle = helpers.computeHoldCameraOffset({ u: 0.24, v: 0.44, zoom: 0.22, roll: 0.014 }, 0, 1.115);
  assert.deepEqual({ ...idle }, { offX: 0, offY: 0, zoom: 0, roll: 0 });

  const chars = [
    { name: 'left', focus: { u: 0.24, v: 0.44, zoom: 0.22, roll: 0.014 }, expectSignX: 1 },
    { name: 'center', focus: { u: 0.51, v: 0.36, zoom: 0.24, roll: -0.008 }, expectSignX: -1 },
    { name: 'right', focus: { u: 0.76, v: 0.45, zoom: 0.22, roll: -0.014 }, expectSignX: -1 },
  ];
  for (const ch of chars) {
    const cam = helpers.computeHoldCameraOffset(ch.focus, 1.0, 1.115);
    assert.ok(cam.zoom > 0.2, `Expected zoom > 0.2 for ${ch.name}`);
    const totalScale = 1.115 + cam.zoom;
    const safeLimit = totalScale - 1.0;
    assert.ok(Math.abs(cam.offX) < safeLimit, `${ch.name} offX=${cam.offX} exceeds safeLimit=${safeLimit}`);
    assert.ok(Math.abs(cam.offY) < safeLimit, `${ch.name} offY=${cam.offY} exceeds safeLimit=${safeLimit}`);
    assert.equal(Math.sign(cam.offX), ch.expectSignX, `${ch.name} pan direction wrong`);
  }
});

test('computeWordCameraCue produces safe per-word cinematic impulses for BG and random lyrics', () => {
  const empty = helpers.computeWordCameraCue(null, -1, 0, 1.115);
  assert.deepEqual({ ...empty }, { targetX: 0, targetY: 0, targetZoom: 0, targetRoll: 0, impX: 0, impY: 0, impZoom: 0, impRoll: 0 });

  const bgW0 = helpers.computeWordCameraCue({ isShortBg: true, slot: 0 }, 0, 3, 1.115);
  const bgW1 = helpers.computeWordCameraCue({ isShortBg: true, slot: 0 }, 1, 3, 1.115);
  assert.ok(bgW0.impZoom > bgW1.impZoom && bgW1.impZoom > 0, 'First BG word should punch stronger than subsequent word');
  assert.equal(Math.sign(bgW0.targetRoll), -Math.sign(bgW1.targetRoll), 'Consecutive BG words should alternate roll sign');
  assert.ok(Math.abs(bgW0.targetX) < 0.06 && Math.abs(bgW0.targetY) < 0.06, 'BG cue must stay well within room margin');

  const leftZone = helpers.computeWordCameraCue({ isShortBg: false, slot: 2, x: 0.24, y: 0.30, rot: -0.04 }, 0, 3, 1.115);
  const rightZone = helpers.computeWordCameraCue({ isShortBg: false, slot: 3, x: 0.78, y: 0.65, rot: 0.04 }, 1, 3, 1.115);
  assert.ok(leftZone.targetX > 0, 'Left-positioned lyric should pan camera slightly toward left (+X)');
  assert.ok(rightZone.targetX < 0, 'Right-positioned lyric should pan camera slightly toward right (-X)');
  assert.ok(leftZone.impZoom > 0 && rightZone.impZoom > 0, 'Each appearing word should fire zoom impulse');
});

test('special word effects classify profanity, occult, glitch, impact, ghost and censor stays pixelated until line ends', () => {
  assert.equal(helpers.classifySpecialWordEffect('Fuck'), 'censor');
  assert.equal(helpers.classifySpecialWordEffect('bastard,'), 'censor');
  assert.equal(helpers.classifySpecialWordEffect('dick?'), 'censor');
  assert.equal(helpers.classifySpecialWordEffect('suck'), 'censor');
  assert.equal(helpers.classifySpecialWordEffect('Spellcaster,'), 'occult');
  assert.equal(helpers.classifySpecialWordEffect('Necromancer,'), 'occult');
  assert.equal(helpers.classifySpecialWordEffect('password?'), 'glitch');
  assert.equal(helpers.classifySpecialWordEffect('6'), 'glitch');
  assert.equal(helpers.classifySpecialWordEffect('bullet'), 'impact');
  assert.equal(helpers.classifySpecialWordEffect('faster,'), 'impact');
  assert.equal(helpers.classifySpecialWordEffect('Nobody'), 'ghost');
  assert.equal(helpers.classifySpecialWordEffect('you'), 'normal');

  // Censor timing: brief crisp reveal -> progressive pixelation -> locked full pixelation without early fade-out
  const flash = helpers.computeCensorMosaicState(0.05);
  assert.equal(flash.isCensoring, false);
  assert.equal(flash.pixelMix, 0);

  const mid = helpers.computeCensorMosaicState(0.20);
  assert.equal(mid.isCensoring, true);
  assert.ok(mid.pixelMix > 0.2 && mid.pixelMix < 0.9, `Expected mid pixelMix, got ${mid.pixelMix}`);

  const late = helpers.computeCensorMosaicState(2.5);
  assert.equal(late.isCensoring, true);
  assert.equal(late.pixelMix, 1);
  assert.equal(late.keepOpaque, true);
});

test('clampLayerTransformForEdges prevents cropped borders of foreground and edge layers from entering viewport', () => {
  const aspect = 16 / 9;
  const roll = 0.022;
  const c = Math.cos(roll);
  const s = Math.abs(Math.sin(roll));
  const reqX = c + s / aspect;
  const reqY = c + s * aspect;

  // Left bottom-corner foreground prop (fg_headphones): huge +offX & +offY must stay outside left & bottom edges
  const hp = helpers.clampLayerTransformForEdges([0.0, 0.71222, 0.22375, 0.97778], 0.45, 0.35, 1.14, roll);
  assert.ok(-hp.scale + hp.offX <= -reqX, `Headphones left edge exposed: ${-hp.scale + hp.offX} vs -${reqX}`);
  assert.ok(-hp.scale + hp.offY <= -reqY, `Headphones bottom edge lifted: ${-hp.scale + hp.offY} vs -${reqY}`);

  // Right bottom-corner foreground prop (fg_laptop): huge -offX & +offY must stay outside right & bottom edges
  const lp = helpers.clampLayerTransformForEdges([0.76187, 0.61111, 1.0, 0.96556], -0.45, 0.35, 1.14, roll);
  assert.ok(lp.scale + lp.offX >= reqX, `Laptop right edge exposed: ${lp.scale + lp.offX} vs ${reqX}`);
  assert.ok(-lp.scale + lp.offY <= -reqY, `Laptop bottom edge lifted: ${-lp.scale + lp.offY} vs -${reqY}`);

  // Full-width bottom foreground (fg_duvet): clamped on left, right, and bottom
  const dvL = helpers.clampLayerTransformForEdges([0.0, 0.61111, 1.0, 1.0], 0.4, 0.4, 1.14, roll);
  assert.ok(-dvL.scale + dvL.offX <= -reqX);
  assert.ok(-dvL.scale + dvL.offY <= -reqY);
  const dvR = helpers.clampLayerTransformForEdges([0.0, 0.61111, 1.0, 1.0], -0.4, -0.2, 1.14, roll);
  assert.ok(dvR.scale + dvR.offX >= reqX);

  // Top-anchored background vines (bg_vines): clamped on top, left, and right
  const vn = helpers.clampLayerTransformForEdges([0.0, 0.0, 1.0, 0.58444], 0.3, -0.4, 1.14, roll);
  assert.ok(vn.scale + vn.offY >= reqY, `Vines top edge exposed: ${vn.scale + vn.offY} vs ${reqY}`);

  // Floating interior layer (center_halo): NOT unnecessarily clamped
  const halo = helpers.clampLayerTransformForEdges([0.30688, 0.00778, 0.52000, 0.20556], 0.25, -0.25, 1.14, roll);
  assert.equal(halo.offX, 0.25);
  assert.equal(halo.offY, -0.25);
});

test('character click mapping routes Gemini->Graphics Hub, Claude->Settings Hub, GPT->Now Playing Hub and parses track metadata', () => {
  const gemini = helpers.resolveCharacterClickAction('right');
  assert.equal(gemini.type, 'hub');
  assert.equal(gemini.hubId, 'gemini');

  const claude = helpers.resolveCharacterClickAction('left');
  assert.equal(claude.type, 'hub');
  assert.equal(claude.hubId, 'claude');

  const gpt = helpers.resolveCharacterClickAction('center');
  assert.equal(gpt.type, 'hub');
  assert.equal(gpt.hubId, 'gpt');

  assert.equal(helpers.resolveCharacterClickAction('unknown'), null);

  // Round-trip hub-to-character hold-focus lock mapping
  assert.equal(helpers.resolveHubFocusChar('gemini'), 'right');
  assert.equal(helpers.resolveHubFocusChar('claude'), 'left');
  assert.equal(helpers.resolveHubFocusChar('gpt'), 'center');
  assert.equal(helpers.resolveHubFocusChar(null), null);

  const parsed = helpers.parseTrackMetadata('SPARKLEWOLF RADIO - Spellcaster!');
  assert.equal(parsed.artist, 'SPARKLEWOLF RADIO');
  assert.equal(parsed.title, 'Spellcaster!');

  const single = helpers.parseTrackMetadata('NightcoreTrack');
  assert.equal(single.title, 'NightcoreTrack');
  assert.equal(single.artist, 'Local Audio');
});

test('computeHoldIntroPhase produces crisp flare, shockwave ring, orbital reticle, and camera punch curves', () => {
  const t0 = helpers.computeHoldIntroPhase(0);
  assert.equal(t0.flareAlpha, 0);
  assert.equal(t0.ringProgress, 0);
  assert.equal(t0.orbitAlpha, 0);

  const peak = helpers.computeHoldIntroPhase(0.09);
  assert.ok(peak.flareAlpha > 0.95, `Expected flare peak > 0.95, got ${peak.flareAlpha}`);
  assert.ok(peak.camPunch > 0.025, `Expected tactile camera impact punch, got ${peak.camPunch}`);

  const mid = helpers.computeHoldIntroPhase(0.32);
  assert.ok(mid.ringProgress > 0.6 && mid.ringAlpha > 0.4, 'Shockwave ring should expand visibly around 0.32s');
  assert.ok(mid.orbitAlpha > 0.2, 'Orbital reticle arcs should begin fading in around 0.32s');

  const settled = helpers.computeHoldIntroPhase(1.2);
  assert.ok(settled.flareAlpha < 0.02, 'Initial flare flash should decay cleanly');
  assert.equal(settled.ringAlpha, 0);
  assert.equal(settled.orbitAlpha, 1);
  assert.equal(settled.camPunch, 0);

  // Per-character bespoke intro motif mapping
  assert.equal(helpers.resolveCharacterIntroMotif('right'), 'prism_star');
  assert.equal(helpers.resolveCharacterIntroMotif('left'), 'sunburst_ember');
  assert.equal(helpers.resolveCharacterIntroMotif('center'), 'sacred_halo');
  assert.equal(helpers.resolveCharacterIntroMotif(null), 'none');
});

test('standard line-only LRC parses multi-timestamps, offset, break markers intact without overlap and isolates from sample demo', () => {
  const stdLrc = `
[ti:Midnight Fox]
[ar:Kemono Synth]
[offset:500]
[00:05.00] Soft neon lights across the quiet bedroom wall
[00:09.00]
[00:12.00][00:24.00] Drift into the velvet moonlight sky
[00:16.50] Run!
[00:16.50] Duplicate timestamp line should not overlap
`;

  const lines = helpers.parseEnhancedLrc(stdLrc);
  assert.equal(lines.length, 4, `Expected 4 deduplicated non-break lines, got ${lines.length}`);
  // Standard LRC / wallpaper-cin offset sign: +500ms shifts lyrics 0.5s earlier (00:05.00 -> 4.50s),
  // and empty [00:09.00] break marker (-0.5s = 8.50s) caps line 0 end cleanly!
  assert.ok(Math.abs(lines[0].start - 4.5) < 0.01);
  assert.ok(lines[0].end < 8.5, `Expected break marker to end line 0 before 8.5s, got ${lines[0].end}`);
  assert.equal(lines[0].syncMode, 'line');
  assert.equal(lines[0].hasWordSync, false);

  // Multi-timestamp line expands to both 11.5s and 23.5s with clean text (no leftover [00:24.00] bracket)
  assert.equal(lines[1].plain, 'Drift into the velvet moonlight sky');
  assert.ok(Math.abs(lines[1].start - 11.5) < 0.01);
  assert.equal(lines[3].plain, 'Drift into the velvet moonlight sky');
  assert.ok(Math.abs(lines[3].start - 23.5) < 0.01);

  // buildLyricChunks splits line-only LRC into punchy 1-3 word kinetic chunks just like word-sync (strictly sequential, zero overlap)
  const chunks = helpers.buildLyricChunks(lines);
  assert.ok(chunks.length >= 7, `Expected line-only lines to split into >= 7 punchy 1-3 word chunks, got ${chunks.length}`);
  assert.equal(chunks[0].syncMode, 'line');
  assert.equal(chunks[0].text, 'Soft neon lights');
  assert.equal(chunks[1].text, 'across the quiet');
  assert.equal(chunks[2].text, 'bedroom wall');
  for (const c of chunks) {
    assert.ok(c.words.length >= 1 && c.words.length <= 3, `Expected 1-3 words per chunk, got ${c.words.length} ("${c.text}")`);
  }
  // Consecutive chunks never overlap and advance sequentially
  for (let i = 0; i < chunks.length - 1; i++) {
    assert.ok(chunks[i].start < chunks[i + 1].start, `Chunk ${i} start does not precede chunk ${i + 1}`);
    assert.ok(chunks[i].end < chunks[i + 1].start, `Chunk ${i} overlaps chunk ${i + 1}`);
  }
  // Short single-word chunk ("Run!") from line-only LRC routes to background slot 0 just like word-sync
  helpers.assignChunkLayouts(chunks, () => 0.42);
  const runChunk = chunks.find((c: any) => c.text === 'Run!');
  assert.ok(runChunk, 'Expected "Run!" chunk');
  assert.equal(runChunk.layout.slot, 0, 'Short line-only chunk should route to background slot 0');

  // Enhanced word-sync line still chunks into punchy 1-3 word chunks
  const enhLines = helpers.parseEnhancedLrc('[00:10.00] <00:10.00>One <00:10.40>two <00:10.80>three <00:11.20>four <00:11.60>five');
  assert.equal(enhLines[0].syncMode, 'word');
  const enhChunks = helpers.buildLyricChunks(enhLines);
  assert.equal(enhChunks.length, 2);
  assert.equal(enhChunks[0].syncMode, 'word');

  // Sample idle demo isolation rules
  assert.equal(helpers.shouldRunSampleIdleDemo({ lyricSource: 'sample', weMediaActive: false, hasCustomAudio: false, isLocalPlaying: false, localTime: 0 }), true);
  assert.equal(helpers.shouldRunSampleIdleDemo({ lyricSource: 'custom', weMediaActive: false, hasCustomAudio: false, isLocalPlaying: false, localTime: 0 }), false);
  assert.equal(helpers.shouldRunSampleIdleDemo({ lyricSource: 'lrclib', weMediaActive: false, hasCustomAudio: false, isLocalPlaying: false, localTime: 0 }), false);
  assert.equal(helpers.shouldRunSampleIdleDemo({ lyricSource: 'sample', weMediaActive: true, hasCustomAudio: false, isLocalPlaying: false, localTime: 0 }), false);
  assert.equal(helpers.shouldRunSampleIdleDemo({ lyricSource: 'sample', weMediaActive: false, hasCustomAudio: true, isLocalPlaying: false, localTime: 0 }), false);
});

test('YouTube/SMTC timeline interpolation advances smoothly even with duration=0 and YouTube query cleaner strips video noise', () => {
  // Smooth interpolation while playing between sparse SMTC updates
  const playingState = {
    active: true,
    playing: true,
    position: 12.0,
    duration: 180.0,
    fallbackDuration: 0,
    lastSyncMs: 1000,
    manualOffsetSec: 0,
  };
  assert.ok(Math.abs(helpers.computeInterpolatedWeMediaTime(playingState, 2750) - 13.75) < 0.001);

  // Freezes cleanly when paused
  const pausedState = { ...playingState, playing: false };
  assert.equal(helpers.computeInterpolatedWeMediaTime(pausedState, 8000), 12.0);

  // Works even when YouTube/browser SMTC reports duration === 0 (unclamped or using LRCLIB fallbackDuration)
  const zeroDurUnclamped = { ...playingState, duration: 0, fallbackDuration: 0 };
  assert.ok(Math.abs(helpers.computeInterpolatedWeMediaTime(zeroDurUnclamped, 5000) - 16.0) < 0.001);

  const zeroDurWithFallback = { ...playingState, position: 198, duration: 0, fallbackDuration: 200 };
  assert.equal(helpers.computeInterpolatedWeMediaTime(zeroDurWithFallback, 9000), 200);

  // Respects manual nudge/seek offset and clamps cleanly at duration and 0
  const nudgedForward = { ...playingState, manualOffsetSec: 10.5 };
  assert.ok(Math.abs(helpers.computeInterpolatedWeMediaTime(nudgedForward, 1000) - 22.5) < 0.001);
  const nudgedNegative = { ...playingState, position: 3, manualOffsetSec: -10 };
  assert.equal(helpers.computeInterpolatedWeMediaTime(nudgedNegative, 1000), 0);

  // Inactive media always returns 0
  assert.equal(helpers.computeInterpolatedWeMediaTime({ ...playingState, active: false }, 5000), 0);

  // YouTube / browser title cleaning for LRCLIB
  assert.equal(
    helpers.cleanMediaQueryForLrclib('Midnight Fox (Official Music Video) - YouTube', 'Kemono Synth - Topic'),
    'Kemono Synth - Midnight Fox',
  );
  assert.equal(
    helpers.cleanMediaQueryForLrclib('Yoasobi - Idol [Lyrics] (MV) | Official Video', 'Ayase / YOASOBI'),
    'Yoasobi - Idol',
  );
  assert.equal(
    helpers.cleanMediaQueryForLrclib('Spellcaster! (Official Audio) - YouTube Music', 'SparklewolfVEVO'),
    'Sparklewolf - Spellcaster!',
  );
  assert.equal(
    helpers.cleanMediaQueryForLrclib('Kenshi Yonezu - Kick Back (4K)', 'Kenshi Yonezu'),
    'Kenshi Yonezu - Kick Back',
  );
  assert.equal(
    helpers.cleanMediaQueryForLrclib('Night Dancer - Sped Up Version', 'imase'),
    'imase - Night Dancer',
  );
});

test('wallpaper-cin line-only engine handles CJK tokenization, credits, bilingual merge, ad-libs, vocal spans, and stale SMTC filtering', () => {
  const richLrc = `
[00:00.50] Producer: Kemono Lab
[00:01.00] 作词：Cinnamley
[00:04.00] 静かな夜に光が揺れる
[00:04.05] Light sways in the quiet night
[00:08.50] Hold on tight (ooh yeah)
[00:12.00] Run!
[00:12.45] Run!
[00:25.00] After a long instrumental break
`;

  const lines = helpers.parseEnhancedLrc(richLrc);
  // Credits dropped, bilingual pair merged (preserving trans), rapid 0.45s repeat preserved!
  assert.equal(lines.length, 5, `Expected 5 clean lyric lines, got ${lines.length}`);
  assert.equal(lines[0].plain, '静かな夜に光が揺れる');
  assert.equal(lines[0].trans, 'Light sways in the quiet night');
  // CJK line tokenized into multiple segments (not 1 giant unbroken string!)
  assert.ok(lines[0].words.length >= 3, `Expected CJK line to tokenize into >= 3 segments, got ${lines[0].words.length}`);

  // Parenthetical ad-lib separated cleanly from main line
  assert.equal(lines[1].plain, 'Hold on tight');
  assert.equal(lines[1].adlib, 'ooh yeah');

  // Rapid vocal repeat at +0.45s preserved
  assert.equal(lines[2].plain, 'Run!');
  assert.equal(lines[3].plain, 'Run!');

  // Long instrumental gap (>9s between 12.45s and 25.00s) caps line 3 vocal end cleanly
  assert.ok(lines[3].end < 16.5, `Expected long gap line end capped cleanly, got ${lines[3].end}`);

  // CJK chunks join cleanly without spurious ASCII spaces and never overlap
  const chunks = helpers.buildLyricChunks(lines);
  assert.ok(chunks[0].isCjk, 'Expected CJK chunk flag');
  assert.ok(!chunks[0].text.includes(' '), `CJK chunk should not insert ASCII spaces: "${chunks[0].text}"`);
  for (let i = 0; i < chunks.length - 1; i++) {
    assert.ok(chunks[i].end < chunks[i + 1].start, `Chunk ${i} overlaps chunk ${i + 1}`);
  }

  // SMTC timeline processor ignores stale duplicate integer-second reports and converges smoothly without backwards snap
  const st = {
    active: true, playing: true, position: 0, duration: 0, fallbackDuration: 0,
    lastSyncMs: 0, lastTlMs: 0, kCur: 0, kRes: [], manualOffsetSec: 0, hasTimeline: false, lastRawPos: -1
  };
  helpers.applyWeMediaTimelineEvent(st, { position: 10, duration: 180 }, 1000);
  const t1 = helpers.computeInterpolatedWeMediaTime(st, 1700); // 10.7s
  assert.ok(Math.abs(t1 - 10.7) < 0.01);
  // Stale duplicate "10" arrives 700ms later -> MUST be ignored so clock stays at 10.7s instead of snapping back to 10.0s!
  const staleRes = helpers.applyWeMediaTimelineEvent(st, { position: 10, duration: 180 }, 1700);
  assert.equal(staleRes.ignored, true);
  assert.ok(Math.abs(helpers.computeInterpolatedWeMediaTime(st, 1700) - 10.7) < 0.01);
  // Next integer second "11" arrives at 2100ms -> non-seek smooth residual convergence (no hard snap back to 11.0 if est=11.1)
  const advRes = helpers.applyWeMediaTimelineEvent(st, { position: 11, duration: 180 }, 2100);
  assert.equal(advRes.isSeek, false);
  // Explicit user seek to 45s -> hard seek snap
  const seekRes = helpers.applyWeMediaTimelineEvent(st, { position: 45, duration: 180 }, 2500);
  assert.equal(seekRes.isSeek, true);
  assert.equal(helpers.computeInterpolatedWeMediaTime(st, 2500), 45);
});

test('Live2D eye blink narrows eye aperture vertically with smooth fade-in/fade-out crossfade', () => {
  // 1. Blink envelope is continuous: 0 -> 1 closing, 1 hold, 1 -> 0 opening
  assert.equal(helpers.computeBlinkEnvelope(0), 0);
  assert.equal(helpers.computeBlinkEnvelope(0.45), 1);
  assert.equal(helpers.computeBlinkEnvelope(1), 0);
  const closeMid = helpers.computeBlinkEnvelope(0.18);
  const openMid = helpers.computeBlinkEnvelope(0.77);
  assert.ok(closeMid > 0.3 && closeMid < 0.7, `Expected smooth closing midpoint, got ${closeMid}`);
  assert.ok(openMid > 0.25 && openMid < 0.75, `Expected smooth opening midpoint, got ${openMid}`);

  // 2. Narrow-first + zero-ghosting fade-in/fade-out crossfade
  const openB  = helpers.computeBlinkBlend(0.0);
  const earlyB = helpers.computeBlinkBlend(0.42);
  const crossB = helpers.computeBlinkBlend(0.65);
  const shutB  = helpers.computeBlinkBlend(1.0);

  assert.equal(openB.irisScaleY, 1.0);
  assert.equal(openB.irisAlpha, 1.0);
  assert.equal(openB.blinkAlpha, 0.0);

  // Early narrowing (b=0.42): eye visibly narrows FIRST while blink layer stays completely hidden and iris stays 100% opaque
  assert.ok(earlyB.irisScaleY < 0.62, `Expected visibly narrowed iris at b=0.42, got ${earlyB.irisScaleY}`);
  assert.equal(earlyB.blinkAlpha, 0.0, 'Closed blink layer must stay hidden while eye is still open/narrowing');
  assert.equal(earlyB.irisAlpha, 1.0, 'Iris must remain 100% opaque during narrowing so white sclera never flashes');

  // Crossfade stage (b=0.65): closed lid fades IN over narrowed opaque iris -> zero bare white sclera leak!
  assert.ok(crossB.irisScaleY < 0.30, `Expected tightly narrowed iris at b=0.65, got ${crossB.irisScaleY}`);
  assert.equal(crossB.irisAlpha, 1.0, `Expected iris to stay opaque while blink lid fades in at b=0.65, got ${crossB.irisAlpha}`);
  assert.ok(crossB.blinkAlpha > 0.20 && crossB.blinkAlpha < 0.80, `Expected smooth blink fade-in at b=0.65, got ${crossB.blinkAlpha}`);
  assert.ok(crossB.headNarrow > 0.85, `Expected eye socket tightly narrowed at b=0.65, got ${crossB.headNarrow}`);

  // Fully closed: iris hidden, closed lid fully opaque and pixel-locked at exact rest
  assert.equal(shutB.irisAlpha, 0.0);
  assert.equal(shutB.blinkAlpha, 1.0);
  assert.equal(shutB.blinkScaleY, 1.0);
  assert.equal(shutB.blinkLift, 0.0);

  // 3. Geometric narrowing collapses white sclera strictly tighter than iris along tilted eye axis and leaves far points untouched
  for (const ch of ['left', 'center', 'right']) {
    const rigCfg = helpers.EYE_RIG[ch];
    const eye = rigCfg.eyes[0];
    const c = Math.cos(rigCfg.tilt);
    const s = Math.sin(rigCfg.tilt);
    const toUv = (lx: number, ly: number): [number, number] => [
      eye.cx + (lx * c - ly * s) / (16 / 9),
      eye.cy + (lx * s + ly * c),
    ];
    const [uTop, vTop] = toUv(0, -0.65 * eye.ry);
    const [uBot, vBot] = toUv(0, +0.65 * eye.ry);
    const openDist = Math.hypot((uTop - uBot) * (16 / 9), vTop - vBot);

    const [nuTop, nvTop] = helpers.deformEyeSocketNarrowing(uTop, vTop, rigCfg, earlyB.headNarrow);
    const [nuBot, nvBot] = helpers.deformEyeSocketNarrowing(uBot, vBot, rigCfg, earlyB.headNarrow);
    const narrowedDist = Math.hypot((nuTop - nuBot) * (16 / 9), nvTop - nvBot);
    assert.ok(narrowedDist < openDist * 0.62, `Expected ${ch} head eye socket to narrow tightly (${narrowedDist} vs ${openDist})`);

    const [iuTop, ivTop] = helpers.deformIrisBlinkAndGaze(uTop, vTop, rigCfg, earlyB, 0, 0);
    const [iuBot, ivBot] = helpers.deformIrisBlinkAndGaze(uBot, vBot, rigCfg, earlyB, 0, 0);
    const irisDist = Math.hypot((iuTop - iuBot) * (16 / 9), ivTop - ivBot);
    assert.ok(irisDist < openDist * 0.65, `Expected ${ch} iris height to narrow (${irisDist} vs ${openDist})`);
    assert.ok(narrowedDist <= irisDist + 1e-6, `Expected ${ch} white sclera (${narrowedDist}) to collapse at least as tightly as iris (${irisDist})`);

    const farU = eye.cx;
    const farV = eye.cy + eye.ry * 4.0;
    const [fOutU, fOutV] = helpers.deformEyeSocketNarrowing(farU, farV, rigCfg, 1.0);
    assert.equal(fOutU, farU);
    assert.equal(fOutV, farV);
  }
});

test('Live2D eye liveliness clamps gaze inside sclera ellipse, couples lid follow, and deepens petting eye-close smoothly', () => {
  // 1. Elliptical sclera gaze clamp keeps extreme cursor/saccade vectors safely inside (0.0028, 0.0017)
  const [inX, inY] = helpers.clampGazeOffset(0.001, -0.0005);
  assert.ok(Math.abs(inX - 0.001) < 1e-9 && Math.abs(inY + 0.0005) < 1e-9);

  const [clX, clY] = helpers.clampGazeOffset(0.05, 0.04);
  const normR = Math.hypot(clX / 0.0028, clY / 0.0017);
  assert.ok(normR <= 1.000001 && normR >= 0.9999, `Expected clamped gaze on unit ellipse, got r=${normR}`);

  // 2. Anatomical lid follow relaxes upper lid slightly when looking down and widens slightly when looking up
  const lookDown = helpers.computeLidFollow(0.0017, true);
  const lookUp = helpers.computeLidFollow(-0.0017, true);
  const disabled = helpers.computeLidFollow(0.0017, false);
  assert.ok(lookDown > 0.05 && lookDown <= 0.10, `Expected gentle positive lid-follow looking down, got ${lookDown}`);
  assert.ok(lookUp < 0 && lookUp >= -0.04, `Expected subtle negative lid-follow looking up, got ${lookUp}`);
  assert.equal(disabled, 0);

  // 3. Hold & petting eye reaction: 0 at rest -> warm soft squint on hold -> cozy deep close when petting
  assert.equal(helpers.computePettingEyeClose(0, 0), 0);
  const holdSquint = helpers.computePettingEyeClose(1.0, 0);
  assert.ok(holdSquint > 0.18 && holdSquint < 0.28, `Expected warm soft squint (~0.22) on calm hold, got ${holdSquint}`);
  const pettingClose = helpers.computePettingEyeClose(1.0, 1.0);
  assert.ok(pettingClose >= 0.90 && pettingClose <= 0.96, `Expected cozy closed eyes on petting, got ${pettingClose}`);

  // 4. combineBlinkAndExpression preserves zero blink ghosting under lid-follow alone and transitions smoothly on petting/blink
  const idleDown = helpers.combineBlinkAndExpression(0, 0, lookDown);
  assert.equal(idleDown.blinkAlpha, 0, 'Lid-follow alone must never expose closed blink overlay');
  assert.ok(idleDown.headNarrow > 0.05 && idleDown.headNarrow < 0.12);

  const calmHoldBlend = helpers.combineBlinkAndExpression(0, holdSquint, 0);
  assert.equal(calmHoldBlend.blinkAlpha, 0, 'Soft hold squint should only narrow aperture without crossfading closed lid');
  assert.ok(calmHoldBlend.irisScaleY < 0.88 && calmHoldBlend.headNarrow > 0.15 && calmHoldBlend.headNarrow < 0.35);

  const deepPetBlend = helpers.combineBlinkAndExpression(0, pettingClose, 0);
  assert.ok(deepPetBlend.blinkAlpha > 0.95 && deepPetBlend.irisAlpha < 0.05, 'Active petting should smoothly crossfade into cozy closed eyes');
});

test('Live2D scene upgrades bound head tilt, unified breeze, plushie squish, foreground prop hits, and window sky light', () => {
  // 1. Unified traveling room breeze stays bounded and propagates across u
  const bCalm = helpers.computeUnifiedBreeze(1.2, 0, 0);
  const bGust = helpers.computeUnifiedBreeze(1.2, 1.2, 1.0);
  assert.ok(bCalm.gust >= 0.10 && bCalm.gust <= 1.65);
  assert.ok(bGust.gust > bCalm.gust && bGust.gust <= 1.65);
  assert.notEqual(bCalm.waveAt(0.2), bCalm.waveAt(0.8), 'Traveling room breeze should vary phase across room width');

  // 2. Collar-locked head tilt leans smoothly into petting and clamps strictly inside +-0.036 rad
  const idleTilt = helpers.computeHeadNeckTilt(0, 0, 0, 0, 1.0);
  assert.equal(idleTilt, 0);
  const petRight = helpers.computeHeadNeckTilt(0, 0, 1.0, 1.0, 1.0);
  const petLeft  = helpers.computeHeadNeckTilt(0, 0, 1.0, -1.0, 1.0);
  assert.ok(petRight > 0.02 && petRight <= 0.036, `Expected safe right petting lean, got ${petRight}`);
  assert.ok(petLeft < -0.015 && petLeft >= -0.036, `Expected safe left petting lean, got ${petLeft}`);
  const extremeTilt = helpers.computeHeadNeckTilt(5.0, 1.0, 1.0, 1.0, 1.6);
  assert.equal(extremeTilt, 0.036, 'Extreme head tilt must hard-clamp at +0.036 rad to protect collar seam');

  // 3. Cinnamoroll plushie squish preserves approximate volume (wider -> slightly shorter) and stays bounded
  const squishRest = helpers.computePlushSquish(0, 0, 0, 0, 0);
  assert.equal(squishRest.sx, 1.0);
  assert.equal(squishRest.sy, 1.0);
  const squishBoop = helpers.computePlushSquish(0.8, 0.5, 1.0, 0.15, 0.4);
  assert.ok(squishBoop.sx > 1.03 && squishBoop.sx <= 1.085);
  assert.ok(squishBoop.sy < 0.98 && squishBoop.sy >= 0.92);

  // 4. Foreground prop hit testing hits headphones & laptop corners without interfering with character faces/torsos
  assert.equal(helpers.hitTestForegroundProp(0.08, 0.88), 'headphones');
  assert.equal(helpers.hitTestForegroundProp(0.92, 0.80), 'laptop');
  assert.equal(helpers.hitTestForegroundProp(0.24, 0.46), null, 'Shiro face should not trigger prop hit');
  assert.equal(helpers.hitTestForegroundProp(0.50, 0.35), null, 'Cinnamley face should not trigger prop hit');
  assert.equal(helpers.hitTestForegroundProp(0.74, 0.46), null, 'Rei face should not trigger prop hit');

  // 5. Window sky intensity increases gently in Night Theme and remains safely bounded
  const dayWin = helpers.computeWindowLightIntensity(2.0, 0.0, 0.1);
  const nightWin = helpers.computeWindowLightIntensity(2.0, 1.0, 0.1);
  assert.ok(nightWin > dayWin && nightWin <= 1.45 && dayWin > 0.2);
});

test('wallpaper-cin multi-provider lyric API helpers parse YAML/YRC/KRC word-sync, split queries, penalize decoys, and rank best matches', () => {
  // 1. Query pair splitting handles "Artist - Song" while ignoring edition tails like "- Remastered"
  const splitPairs = helpers.buildWallpaperCinQueryPairs('YOASOBI - Idol', 'YouTube');
  assert.equal(splitPairs.length, 3);
  assert.deepEqual({ ...splitPairs[1] }, { t: 'Idol', a: 'YOASOBI', split: true });

  const editionPairs = helpers.buildWallpaperCinQueryPairs('Bohemian Rhapsody - Remastered 2011', 'Queen');
  assert.equal(editionPairs.length, 1, 'Edition tails like "- Remastered" must not split as Artist - Title');

  // 2. LRCLIB YAML lyricsfile -> enhanced word-synced LRC
  const sampleYaml = [
    'lines:',
    '  - text: "Neon dream"',
    '    start_ms: 12500',
    '    end_ms: 18500',
    '    words:',
    '      - text: "Neon"',
    '        start_ms: 12500',
    '      - text: "dream"',
    '        start_ms: 13200',
  ].join('\n');
  const yamlLrc = helpers.parseLrclibYamlLyricsfile(sampleYaml);
  assert.ok(yamlLrc && yamlLrc.includes('[00:12.50]<00:12.50>Neon <00:13.20>dream'), `Unexpected YAML LRC: ${yamlLrc}`);
  assert.ok(yamlLrc.includes('[00:18.50]'), 'Expected trailing end_ms break marker when no next line follows');

  const syllableYaml = [
    'lines:',
    '  - text: "Starlight sky"',
    '    start_ms: 10000',
    '    words:',
    '      - text: "Star"',
    '        start_ms: 10000',
    '      - text: "light "',
    '        start_ms: 10500',
    '      - text: "sky"',
    '        start_ms: 11100',
  ].join('\n');
  assert.equal(helpers.parseLrclibYamlLyricsfile(syllableYaml), '[00:10.00]<00:10.00>Starlight <00:11.10>sky');

  // 3. NetEase YRC -> enhanced word-synced LRC
  const yrcLrc = helpers.parseNeteaseYrcToLrc('[10000,2500](10000,500,0)Star(10500,600,0)light (11100,900,0)sky');
  assert.equal(yrcLrc, '[00:10.00]<00:10.00>Starlight <00:11.10>sky');

  // 4. Kugou KRC -> enhanced word-synced LRC (word timestamps offset from line start)
  const krcLrc = helpers.parseKugouKrcToLrc('[20000,3000]<0,400,0>Moon <400,700,0>glow');
  assert.equal(krcLrc, '[00:20.00]<00:20.00>Moon <00:20.40>glow');

  // 5. Decoy LRC penalty detects machine-even spacing and overrun past track duration
  const evenDecoyLrc = Array.from({ length: 10 }, (_, i) => `[00:${String(10 + i * 3).padStart(2, '0')}.00] Line ${i}`).join('\n');
  assert.ok(helpers.computeLrcDecoyPenalty(evenDecoyLrc, 180) >= 2.5, 'Machine-even LRC should be penalized');
  const naturalLrc = '[00:05.20] A\n[00:07.85] B\n[00:12.10] C\n[00:14.00] D\n[00:19.40] E\n[00:21.10] F\n[00:26.80] G\n[00:28.90] H';
  assert.equal(helpers.computeLrcDecoyPenalty(naturalLrc, 180), 0);

  // 6. Candidate ranking prefers matching duration + word-sync over wrong duration or decoy LRC
  const ranked = helpers.rankLyricCandidates([
    { src: 'lrclib', title: 'Spellcaster!', artist: 'SPARKLEWOLF RADIO', dur: 192, lrc: evenDecoyLrc },
    { src: 'lrclib', title: 'Spellcaster!', artist: 'SPARKLEWOLF RADIO', dur: 192, lrc: naturalLrc },
    { src: 'netease', title: 'Spellcaster!', artist: 'SPARKLEWOLF RADIO', dur: 192, lrc: '[00:05.20]<00:05.20>Spell <00:05.90>caster!' },
    { src: 'kugou', title: 'Totally Different Song', artist: 'Random', dur: 240, lrc: naturalLrc },
  ], 'Spellcaster!', 'SPARKLEWOLF RADIO', 192, true);

  assert.equal(ranked.length, 3, 'Unrelated song should be filtered out by strictFilter');
  assert.equal(ranked[0].src, 'netease', 'Exact-match word-synced candidate should rank #1');
  assert.equal(ranked[0].word, true);
  assert.equal(ranked[ranked.length - 1].pen >= 2.5, true, 'Decoy LRC should be ranked last');
});

test('BG-lyric glowing eyes stay bright on dimmed silhouettes, extinguish cleanly on blink, and adaptive 5-band audio detects onsets, drops & stereo', () => {
  // 1. BG-lyric eye glow: off at rest, luminous when bgLyricDim=1 & eyes open, pulses with audio, 0 when blinked shut
  const offGlow = helpers.computeBgLyricEyeGlow(0, 0, 0.5, 1.0);
  assert.equal(offGlow.shaderGlow, 0);
  assert.equal(offGlow.auraAlpha, 0);

  const openGlow = helpers.computeBgLyricEyeGlow(1.0, 0.0, 0.0, 1.0);
  const beatGlow = helpers.computeBgLyricEyeGlow(1.0, 0.0, 0.8, 1.0);
  assert.ok(openGlow.shaderGlow > 0.85 && openGlow.auraAlpha > 0.50, `Expected strong eye glow during BG lyric, got ${JSON.stringify(openGlow)}`);
  assert.ok(beatGlow.shaderGlow > openGlow.shaderGlow && beatGlow.auraScale > openGlow.auraScale, 'Audio beat pulse should boost glowing eyes');

  const blinkedGlow = helpers.computeBgLyricEyeGlow(1.0, 1.0, 0.8, 1.0);
  assert.equal(blinkedGlow.shaderGlow, 0, 'Closed eyelid must extinguish eye glow completely');
  assert.equal(blinkedGlow.auraAlpha, 0, 'Closed eyelid must extinguish 2D eye bloom aura completely');

  // 2. Adaptive 5-band audio engine: silence stays quiet (no noise-floor amplification), quiet tracks get AGC lift,
  //    spectral-flux detects kick/snare/hi-hat with cooldown, dropIntensity surges on chorus, and stereoPan tracks L/R
  const st: any = {
    subEnv: 0, bassEnv: 0, midEnv: 0, vocalEnv: 0, highEnv: 0, energy: 0,
    prevBass: 0, prevMid: 0, prevHigh: 0, subAvg: 0, midAvg: 0, highAvg: 0,
    agcPeak: 0.32, agcGain: 1.0, longEnergy: 0, dropIntensity: 0,
    stereoPan: 0, kickHit: 0, snareHit: 0, hatHit: 0,
    kickCd: 0, snareCd: 0, hatCd: 0, lastKickAge: 0, bpmEst: 120, beatPhase: 0, musicDrive: 0
  };
  for (let i = 0; i < 20; i++) {
    helpers.stepAdaptiveAudioEngine(st, { sub: 0, bass: 0, mid: 0, vocal: 0, high: 0, stereoL: 0, stereoR: 0 }, 0.016);
  }
  assert.equal(st.energy, 0);
  assert.equal(st.kickHit, 0);
  assert.equal(st.dropIntensity, 0);

  // Quiet verse settles into AGC lift (> 1.15)
  for (let i = 0; i < 30; i++) {
    helpers.stepAdaptiveAudioEngine(st, { sub: 0.16, bass: 0.18, mid: 0.14, vocal: 0.15, high: 0.10, stereoL: 0.20, stereoR: 0.08 }, 0.016);
  }
  assert.ok(st.agcGain > 1.15, `Expected AGC lift on quiet track, got ${st.agcGain}`);
  assert.ok(st.stereoPan < -0.15, `Expected negative (left) stereo pan when stereoL > stereoR, got ${st.stereoPan}`);

  // Sudden chorus drop + strong kick, snare, and hi-hat transient on Right stereo channel
  helpers.stepAdaptiveAudioEngine(st, { sub: 0.92, bass: 0.88, mid: 0.78, vocal: 0.72, high: 0.80, stereoL: 0.25, stereoR: 0.85 }, 0.016);
  assert.ok(st.kickHit > 0.3, `Expected strong kickHit on low-end onset, got ${st.kickHit}`);
  assert.ok(st.snareHit > 0.3, `Expected strong snareHit on mid onset, got ${st.snareHit}`);
  assert.ok(st.hatHit > 0.3, `Expected strong hatHit on high onset, got ${st.hatHit}`);

  // Immediate next frame inside cooldown must NOT double-trigger kickHit
  helpers.stepAdaptiveAudioEngine(st, { sub: 0.95, bass: 0.92, mid: 0.80, vocal: 0.75, high: 0.82, stereoL: 0.25, stereoR: 0.85 }, 0.016);
  assert.equal(st.kickHit, 0, 'Kick refractory cooldown should prevent double-firing on consecutive frames');

  // Sustained chorus builds dropIntensity cleanly and shifts stereoPan right
  for (let i = 0; i < 20; i++) {
    helpers.stepAdaptiveAudioEngine(st, { sub: 0.85, bass: 0.82, mid: 0.75, vocal: 0.72, high: 0.70, stereoL: 0.20, stereoR: 0.85 }, 0.016);
  }
  assert.ok(st.dropIntensity > 0.35, `Expected dropIntensity surge during chorus, got ${st.dropIntensity}`);
  assert.ok(st.stereoPan > 0.15, `Expected positive (right) stereo pan when stereoR > stereoL, got ${st.stereoPan}`);

  // 3. Exact round-trip inverse fisheye projection keeps fxCanvas glows pixel-locked to POST_FS warped WebGL eyes & props
  const aspect = 16 / 9;
  const fishK = 0.55 * 0.55;
  const maxR2 = 0.25 * (aspect * aspect + 1.0);
  const zoom = 1.0 / (1.0 + fishK * maxR2);
  for (const [ndcX, ndcY] of [[-0.65, 0.10], [0.02, 0.32], [0.58, 0.08], [-0.90, -0.78], [0.88, -0.62]]) {
    const [sx, sy] = helpers.projectNdcThroughFisheye(ndcX, ndcY, fishK, aspect);
    // Forward POST_FS fisheye formula at screen NDC (sx, sy) must recover exact scene NDC (ndcX, ndcY)
    const px = sx * 0.5 * aspect;
    const py = sy * 0.5;
    const r2 = px * px + py * py;
    const recX = (px * zoom * (1.0 + fishK * r2) / aspect) * 2.0;
    const recY = (py * zoom * (1.0 + fishK * r2)) * 2.0;
    assert.ok(Math.abs(recX - ndcX) < 1e-6 && Math.abs(recY - ndcY) < 1e-6,
      `Fisheye round-trip mismatch for (${ndcX},${ndcY}): got (${recX},${recY})`);
  }
  // 4. Towering Slot 0 BG lyric neon bloom: off when inactive, reactive to beat/drop, distinct Night/special neon tints
  const neonOff = helpers.computeBgLyricNeonGlow(0, 0.8, 0.5, 1.0, false, 'normal');
  assert.equal(neonOff.bloomIntensity, 0);
  assert.equal(neonOff.coreBoost, 0);
  assert.equal(neonOff.rimAlpha, 0);

  const neonBase = helpers.computeBgLyricNeonGlow(1.0, 0.0, 0.0, 1.0, false, 'normal');
  const neonDrop = helpers.computeBgLyricNeonGlow(1.0, 0.9, 0.8, 1.0, false, 'normal');
  assert.ok(neonBase.bloomIntensity > 0.8 && neonBase.rimAlpha > 0.5, `Expected vivid BG lyric neon glow, got ${JSON.stringify(neonBase)}`);
  assert.ok(neonDrop.bloomIntensity > neonBase.bloomIntensity && neonDrop.roomBacklight > neonBase.roomBacklight, 'Beat/drop should amplify BG lyric neon bloom');
  assert.ok(neonBase.tint[0] > 0.8 && neonBase.tint[2] > 0.9, 'Default BG lyric neon should be synthwave magenta-violet');

  const neonNight = helpers.computeBgLyricNeonGlow(1.0, 0.4, 0.2, 1.0, true, 'normal');
  assert.ok(neonNight.tint[2] > neonNight.tint[0], 'Night Theme BG lyric neon should shift to electric ice-cyan');

  const neonCensor = helpers.computeBgLyricNeonGlow(1.0, 0.4, 0.2, 1.0, true, 'censor');
  assert.ok(neonCensor.tint[0] > 0.9 && neonCensor.tint[1] < 0.4, 'Censor BG lyric neon should shift to hot crimson-magenta');
});

test('Test Track #2 (fur:trash - NAIVE) inline-tag YAML parses word-sync, silence breaks, clean parens, and stutter effects', () => {
  const naiveTrack = helpers.BUILTIN_TRACKS.find((t: any) => t.id === 'naive');
  assert.ok(naiveTrack, 'Expected built-in NAIVE track in BUILTIN_TRACKS');
  assert.equal(naiveTrack.src, 'assets/music/naive.mp3');

  const lrc = helpers.parseLrclibYamlLyricsfile(helpers.SAMPLE_NAIVE_YAML);
  assert.ok(lrc, 'Inline <mm:ss.xx> YAML format must convert to Enhanced LRC');
  assert.ok(lrc.includes('[01:02.93]'), 'Empty break line at 62930ms must emit [01:02.93] silence marker');
  assert.ok(lrc.includes('[02:20.24]'), 'Empty break line at 140240ms must emit [02:20.24] silence marker');

  const lines = helpers.parseEnhancedLrc(lrc);
  assert.equal(lines.length, 43, `Expected 43 non-empty lyric lines in NAIVE, got ${lines.length}`);
  assert.ok(lines.every((ln: any) => ln.syncMode === 'word'), 'Every NAIVE line should preserve word-level sync');

  // Full-line parenthesized whispers strip orphan outer parens cleanly across chunks
  assert.equal(lines[0].words[0].text, "don't");
  assert.equal(lines[0].words[lines[0].words.length - 1].text, 'it!');

  // Leading apostrophe on "'cause" is preserved intact
  const causeLine = lines.find((ln: any) => Math.abs(ln.start - 52.09) < 0.05);
  assert.ok(causeLine && causeLine.words[0].text === "'cause", 'Expected leading apostrophe in "\'cause" to stay intact');

  // Breakcore instrumental drop (1:02.93 - 1:26.73) has zero lingering chunks
  const chunks = helpers.buildLyricChunks(lines);
  const midDrop = chunks.filter((c: any) => c.start <= 72.0 && c.end >= 72.0);
  assert.equal(midDrop.length, 0, 'Breakcore drop at 1:12 must have zero active lyric chunks');

  // Final line "(take care-)" parses cleanly even without end_ms
  const lastLine = lines[lines.length - 1];
  assert.equal(lastLine.words[0].text, 'take');
  assert.equal(lastLine.words[1].text, 'care-');

  // Stutter cut-offs and emotional keywords map cleanly
  assert.equal(helpers.classifySpecialWordEffect('e-'), 'glitch');
  assert.equal(helpers.classifySpecialWordEffect('s-'), 'glitch');
  assert.equal(helpers.classifySpecialWordEffect('mature-'), 'glitch');
  assert.equal(helpers.classifySpecialWordEffect('fore-'), 'glitch');
  assert.equal(helpers.classifySpecialWordEffect('care-'), 'glitch');
  assert.equal(helpers.classifySpecialWordEffect('blood'), 'impact');
  assert.equal(helpers.classifySpecialWordEffect('ruined'), 'impact');
  assert.equal(helpers.classifySpecialWordEffect('naive'), 'ghost');
});

test('Music Section Director transitions calm -> build -> drop_show, enforces Drop Show anti-blowout/camera bounds, and persists local settings safely', () => {
  // 1. Calm whisper intro stays calm with low Drop Show mix
  const dir = helpers.createMusicDirectorState();
  for (let i = 0; i < 40; i++) {
    helpers.stepMusicSectionDirector(
      dir,
      { energy: 0.14, subEnv: 0.12, bassEnv: 0.14, kickHit: 0, snareHit: 0, hatHit: 0, dropIntensity: 0.04, stereoPan: 0, playing: true },
      { hasLyric: true, isWhisper: true, isShortBg: false, hasLyricsLoaded: true },
      0.033,
      { enabled: true, intensity: 1.0 }
    );
  }
  assert.equal(dir.section, 'calm', `Expected calm during whisper intro, got ${dir.section}`);
  assert.ok(dir.dropShowMix < 0.08, `Expected near-zero dropShowMix in calm intro, got ${dir.dropShowMix}`);
  const calmFx = helpers.computeDropShowVisuals(dir, { stereoPan: 0 }, 2.0, 0, false, 1.0);
  assert.ok(calmFx.chromaMult < 0.9, 'Calm section should soften harsh chroma');

  // 2. Rising energy + snare/hat density triggers build tension
  for (let i = 0; i < 30; i++) {
    helpers.stepMusicSectionDirector(
      dir,
      { energy: 0.34, subEnv: 0.30, bassEnv: 0.32, kickHit: i % 6 === 0 ? 0.5 : 0, snareHit: i % 4 === 0 ? 0.6 : 0, hatHit: 0.4, dropIntensity: 0.22, stereoPan: 0.1, playing: true },
      { hasLyric: true, isWhisper: false, isShortBg: false, hasLyricsLoaded: true },
      0.033,
      { enabled: true, intensity: 1.0 }
    );
  }
  assert.ok(dir.buildTension > 0.25, `Expected rising buildTension during build-up, got ${dir.buildTension}`);

  // 3. Lyric-less breakcore drop (like NAIVE 1:02-1:26) activates Drop Show with bounded camera & anti-blowout lights
  for (let i = 0; i < 55; i++) {
    helpers.stepMusicSectionDirector(
      dir,
      { energy: 0.78, subEnv: 0.85, bassEnv: 0.82, kickHit: i % 4 === 0 ? 0.95 : 0, snareHit: i % 5 === 0 ? 0.85 : 0, hatHit: 0.7, dropIntensity: 0.85, stereoPan: 0.4, playing: true },
      { hasLyric: false, isWhisper: false, isShortBg: false, hasLyricsLoaded: true },
      0.033,
      { enabled: true, intensity: 1.0 }
    );
  }
  assert.equal(dir.section, 'drop_show', `Expected drop_show during lyric-less breakcore drop, got ${dir.section}`);
  assert.ok(dir.dropShowMix > 0.75, `Expected strong dropShowMix during drop, got ${dir.dropShowMix}`);

  const dropFx = helpers.computeDropShowVisuals(dir, { stereoPan: 0.4 }, 5.5, 0, false, 1.2);
  assert.ok(dropFx.camZoom > 0.02 && dropFx.camZoom <= 0.075, `Drop camZoom out of safe bounds: ${dropFx.camZoom}`);
  assert.ok(Math.abs(dropFx.camRoll) <= 0.016, `Drop camRoll out of safe bounds: ${dropFx.camRoll}`);
  assert.equal(dropFx.beamAlpha, 0, 'Downward stage spotlight beams must stay disabled (anti-AI-slop)');
  assert.ok(dropFx.eyeGlowBoost > 0.40 && dropFx.eyeGlowBoost <= 0.82, `Drop eyeGlowBoost out of range: ${dropFx.eyeGlowBoost}`);

  // Hold-on-character damping & prefers-reduced-motion safety
  const heldFx = helpers.computeDropShowVisuals(dir, { stereoPan: 0.4 }, 5.5, 1.0, false, 1.2);
  assert.ok(heldFx.camZoom < dropFx.camZoom * 0.35, 'Focusing a character must strongly damp Drop Show camera motion');

  const rmFx = helpers.computeDropShowVisuals(dir, { stereoPan: 0.4 }, 5.5, 0, true, 1.2);
  assert.equal(rmFx.camZoom, 0, 'Reduced motion must zero Drop Show camera zoom');
  assert.equal(rmFx.camRoll, 0, 'Reduced motion must zero Drop Show camera roll');
  assert.equal(rmFx.glitchBoost, 0, 'Reduced motion must zero Drop Show glitch boost');

  // 4. Local settings serialization / deserialization with range clamping & corruption resilience
  const detailDefaults = { fxDetail: 0.55 };
  for (const [input, expected] of [[-1, 0], [0.7, 0.7], [2, 1]]) {
    const saved = helpers.serializeUserSettings({ fxDetail: input }, {});
    assert.equal(helpers.deserializeUserSettings(saved, detailDefaults).cfg.fxDetail, expected);
  }
  assert.equal(helpers.deserializeUserSettings(JSON.stringify({v:1,cfg:{}}), detailDefaults).cfg.fxDetail, 0.55);
  const json = helpers.serializeUserSettings(
    { nightTheme: false, glow: 1.35, lyricOffsetMs: -225, autoDirector: false, dropShowIntensity: 1.25, fxFisheye: 0.9 },
    {
      layerVisible: { bg_room: true, fg_laptop: false },
      activeBuiltinTrackId: 'spellcaster',
      activeMotionPreset: 'hyper',
      activeFxPreset: 'breakcore',
      trackOffsets: { 'fur:trash - naive': -150, 'sparklewolf radio - spellcaster!': 125 }
    }
  );
  const restored = helpers.deserializeUserSettings(json, { nightTheme: true, glow: 1.0, autoDirector: true, dropShowIntensity: 1.0 });
  assert.equal(restored.ok, true);
  assert.equal(restored.cfg.nightTheme, false);
  assert.equal(restored.cfg.glow, 1.35);
  assert.equal(restored.cfg.autoDirector, false);
  assert.equal(restored.cfg.dropShowIntensity, 1.25);
  assert.equal(restored.layerVisible.fg_laptop, false);
  assert.equal(restored.activeBuiltinTrackId, 'spellcaster');
  assert.equal(restored.trackOffsets['fur:trash - naive'], -150);

  // Corrupted & out-of-range payload clamps safely without crashing
  const corrupt = helpers.deserializeUserSettings('{"v":1,"cfg":{"glow":999,"dropShowIntensity":-5,"nightTheme":"invalid"}}', { glow: 1.0, dropShowIntensity: 1.0, nightTheme: true });
  assert.equal(corrupt.ok, true);
  assert.equal(corrupt.cfg.glow, 2);
  assert.equal(corrupt.cfg.dropShowIntensity, 0);
  assert.equal(corrupt.cfg.nightTheme, true);

  const badJson = helpers.deserializeUserSettings('{not-json', { glow: 1.0 });
  assert.equal(badJson.ok, false);
  assert.equal(badJson.cfg.glow, 1.0);
});

test('Circadian 24h atmosphere solver, window weather engine, corner clock formatter, and enum persistence clamping', () => {
  // 1. 24-hour circadian phases & anti-blowout RGB clamping
  const dawn = helpers.computeCircadianAtmosphere(6.25, 'auto');
  const day = helpers.computeCircadianAtmosphere(12.5, 'auto');
  const dusk = helpers.computeCircadianAtmosphere(18.0, 'auto');
  const night = helpers.computeCircadianAtmosphere(23.5, 'auto');

  assert.equal(dawn.phase, 'dawn');
  assert.equal(day.phase, 'day');
  assert.equal(dusk.phase, 'dusk');
  assert.equal(night.phase, 'night');

  assert.equal(day.nightFactor, 0);
  assert.equal(day.starVisibility, 0, 'Midday must not show twinkling stars');
  assert.ok(night.nightFactor > 0.95 && night.starVisibility > 0.9, 'Late night should show full moonlight & stars');
  assert.ok(dawn.rayTint[0] > dawn.rayTint[2], 'Dawn rays should carry warm golden-peach hue');
  assert.ok(dusk.skyTint[0] > dusk.skyTint[1], 'Dusk sky should carry warm amber-violet hue');
  assert.ok(night.skyTint[2] > night.skyTint[0], 'Night sky should shift to cool midnight blue');

  // Manual override supersedes local clock hour
  const forcedDusk = helpers.computeCircadianAtmosphere(12.0, 'dusk');
  assert.equal(forcedDusk.phase, 'dusk');
  assert.ok(forcedDusk.nightFactor > 0.25 && forcedDusk.nightFactor < 0.5);

  // Every circadian tint channel stays within safe anti-blowout range [0.35, 1.12]
  for (let h = 0; h < 24; h += 0.75) {
    const a = helpers.computeCircadianAtmosphere(h, 'auto');
    for (const vec of [a.skyTint, a.rayTint, a.shadowTint, a.hiTint]) {
      for (const c of vec) {
        assert.ok(c >= 0.35 && c <= 1.12, `Hour ${h} tint out of safe bounds: ${c}`);
      }
    }
  }

  // 2. Window weather simulation (rain streaks + glass drops + clamped lightning + reduced-motion safety + night meteors)
  let seed = 1337;
  const rng = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const ws = helpers.createWindowWeatherState(rng);
  const startY = ws.particles[0].y;
  ws.lightningCd = 0;
  const rainRes = helpers.stepWindowWeather(ws, 0.033, {
    weatherMode: 'rain', intensity: 1.2, breezeX: 0.4, bassEnv: 0.85, kickHit: 0.9, starVisibility: 0.8, reducedMotion: false
  });
  assert.ok(ws.particles[0].y !== startY, 'Rain particles must advect downward');
  assert.ok(rainRes.weatherDim > 0.15 && rainRes.weatherDim <= 0.42, `Rain weatherDim out of bounds: ${rainRes.weatherDim}`);
  assert.ok(rainRes.lightningFlash > 0 && rainRes.lightningFlash <= 0.22, `Lightning flash must be gently clamped: ${rainRes.lightningFlash}`);

  // Reduced motion disables lightning triggers cleanly
  ws.lightningCd = 0;
  ws.lightningFlash = 0;
  const rmRain = helpers.stepWindowWeather(ws, 0.033, {
    weatherMode: 'rain', intensity: 1.4, breezeX: 0.4, bassEnv: 0.95, kickHit: 1.0, starVisibility: 0.8, reducedMotion: true
  });
  assert.equal(rmRain.lightningFlash, 0, 'Reduced motion must disable lightning flashes');

  // Clear night sky triggers shooting star after wait timer expires
  ws.meteor.wait = 0.01;
  ws.meteor.active = false;
  helpers.stepWindowWeather(ws, 0.033, {
    weatherMode: 'clear', intensity: 1.0, breezeX: 0, bassEnv: 0, kickHit: 0, starVisibility: 0.95, reducedMotion: false
  });
  assert.equal(ws.meteor.active, true, 'Clear starry night should trigger shooting star when timer elapses');

  // 3. Discreet corner clock formatting
  const clk = helpers.formatAmbientClockLabel(new Date(2026, 11, 10, 6, 5), dawn, 'sakura');
  assert.equal(clk.timeText, '06:05');
  assert.equal(clk.metaText, 'Bình minh · Hoa anh đào');

  // 4. Local settings persistence for atmosphere enums + corrupt enum rejection
  const saved = helpers.serializeUserSettings(
    { timeMode: 'dusk', weatherMode: 'rain', weatherIntensity: 1.25, showCornerClock: false },
    {}
  );
  const loaded = helpers.deserializeUserSettings(saved, {
    timeMode: 'auto', weatherMode: 'clear', weatherIntensity: 1.0, showCornerClock: true
  });
  assert.equal(loaded.ok, true);
  assert.equal(loaded.cfg.timeMode, 'dusk');
  assert.equal(loaded.cfg.weatherMode, 'rain');
  assert.equal(loaded.cfg.weatherIntensity, 1.25);
  assert.equal(loaded.cfg.showCornerClock, false);

  const badEnum = helpers.deserializeUserSettings(
    '{"v":1,"cfg":{"timeMode":"mars","weatherMode":"tornado","weatherIntensity":99}}',
    { timeMode: 'auto', weatherMode: 'clear', weatherIntensity: 1.0 }
  );
  assert.equal(badEnum.ok, true);
  assert.equal(badEnum.cfg.timeMode, 'auto', 'Unknown timeMode enum must fall back to default');
  assert.equal(badEnum.cfg.weatherMode, 'clear', 'Unknown weatherMode enum must fall back to default');
  assert.equal(badEnum.cfg.weatherIntensity, 1.5, 'Out-of-range weatherIntensity must clamp to 1.5');
});

test('BPM tempo tracker, stereo 3-character groove, depth-separated whisper/sub-lyrics, and settings persistence', () => {
  // 1. BPM tracker locks cleanly onto 128 BPM and 172 BPM onset streams & decays cleanly in silence
  const runBeatStream = (targetBpm: number, durationSec: number) => {
    const st = helpers.createBpmTrackerState();
    const dt = 0.02;
    const period = 60 / targetBpm;
    let nextBeat = 0.04;
    let snap = null;
    for (let t = 0; t < durationSec; t += dt) {
      let kickHit = 0.02;
      if (t >= nextBeat) {
        kickHit = 0.85;
        nextBeat += period;
      }
      snap = helpers.stepBpmTracker(st, { kickHit, snareHit: 0.02, energy: 0.65, playing: true }, dt, { enabled: true });
    }
    return { st, snap };
  };

  const lock128 = runBeatStream(128, 7.0);
  assert.ok(Math.abs(lock128.snap.bpm - 128) <= 3.0, `Expected ~128 BPM lock, got ${lock128.snap.bpm}`);
  assert.ok(lock128.snap.confidence >= 0.45, `Expected solid confidence at 128 BPM, got ${lock128.snap.confidence}`);

  const lock172 = runBeatStream(172, 7.0);
  assert.ok(Math.abs(lock172.snap.bpm - 172) <= 3.5, `Expected ~172 BPM lock, got ${lock172.snap.bpm}`);
  assert.ok(lock172.snap.confidence >= 0.45, `Expected solid confidence at 172 BPM, got ${lock172.snap.confidence}`);

  // Silence decays confidence smoothly
  const startConf = lock128.st.confidence;
  let silentSnap = lock128.snap;
  for (let i = 0; i < 120; i++) {
    silentSnap = helpers.stepBpmTracker(lock128.st, { kickHit: 0, snareHit: 0, energy: 0, playing: false }, 0.02, { enabled: true });
  }
  assert.ok(silentSnap.confidence < startConf * 0.25, 'Silence must decay BPM confidence cleanly');

  // Reduced motion damps beatPulse
  const rmSt = helpers.createBpmTrackerState();
  rmSt.beatPhase = 0.98;
  rmSt.confidence = 0.9;
  const fullPulse = helpers.stepBpmTracker({ ...rmSt, onsets: [] }, { kickHit: 0.1, snareHit: 0, energy: 0.5, playing: true }, 0.02, { enabled: true, reducedMotion: false }).beatPulse;
  const rmPulse = helpers.stepBpmTracker({ ...rmSt, onsets: [] }, { kickHit: 0.1, snareHit: 0, energy: 0.5, playing: true }, 0.02, { enabled: true, reducedMotion: true }).beatPulse;
  assert.ok(rmPulse < fullPulse * 0.5, 'Reduced motion must scale down beatPulse');

  // 2. Stereo 3-character groove shifts energy left/right by stereoPan, respects beat parity, clamps & damps on hold
  const baseAudio = { energy: 0.8, subEnv: 0.75, bassEnv: 0.72, midEnv: 0.55, vocalEnv: 0.70, highEnv: 0.76, hatHit: 0.65, stereoPan: -0.85 };
  const bpmDown = { bpm: 128, confidence: 0.9, beatPhase: 0.12, barBeat: 0, beatPulse: 0.9, halfBeatPulse: 0.2 };
  const bpmOff  = { bpm: 128, confidence: 0.9, beatPhase: 0.12, barBeat: 1, beatPulse: 0.9, halfBeatPulse: 0.85 };

  const panLeftGroove = helpers.computeStereoCharacterGroove(bpmDown, baseAudio, {}, { enabled: true });
  const panRightGroove = helpers.computeStereoCharacterGroove(bpmDown, { ...baseAudio, stereoPan: 0.85 }, {}, { enabled: true });
  assert.ok(panLeftGroove.left.earL > panRightGroove.left.earL, 'Left stereo pan must boost Shiro (Left) ear groove');
  assert.ok(panRightGroove.right.earR > panLeftGroove.right.earR, 'Right stereo pan must boost Rei (Right) ear groove');

  const beat1Center = helpers.computeStereoCharacterGroove(bpmDown, { ...baseAudio, stereoPan: 0 }, {}, { enabled: true });
  const beat2Center = helpers.computeStereoCharacterGroove(bpmOff, { ...baseAudio, stereoPan: 0 }, {}, { enabled: true });
  assert.ok(beat1Center.center.haloGlow > beat2Center.center.haloGlow, 'Downbeat 1 must boost Cinnamley halo glow over beat 2');
  assert.ok(beat2Center.right.earR > beat1Center.right.earR, 'Off-beat 2 + half-beat must boost Rei fox ear agility');

  // Anatomical clamps under extreme audio & spring overdrive
  const extremeGroove = helpers.computeStereoCharacterGroove(
    bpmDown,
    { energy: 2, subEnv: 2, bassEnv: 2, midEnv: 2, vocalEnv: 2, highEnv: 2, hatHit: 2, stereoPan: -1 },
    {},
    { enabled: true, audioScale: 2.2, springScale: 2.0 }
  );
  assert.ok(Math.abs(extremeGroove.left.headRot) <= 0.022 + 1e-9);
  assert.ok(Math.abs(extremeGroove.center.headRot) <= 0.018 + 1e-9);
  assert.ok(Math.abs(extremeGroove.right.headRot) <= 0.022 + 1e-9);
  assert.ok(Math.abs(extremeGroove.left.earL) <= 0.048 + 1e-9);
  assert.ok(extremeGroove.center.haloGlow <= 0.28 + 1e-9);

  // Hold/petting damps character groove cleanly
  const heldGroove = helpers.computeStereoCharacterGroove(bpmDown, baseAudio, { left: 1, center: 1, right: 1 }, { enabled: true });
  assert.ok(Math.abs(heldGroove.left.earL) < Math.abs(panLeftGroove.left.earL) * 0.25, 'Holding Shiro must damp BPM ear groove');

  // Disabled toggle returns strict zero
  const offGroove = helpers.computeStereoCharacterGroove(bpmDown, baseAudio, {}, { enabled: false });
  assert.equal(offGroove.left.headRot, 0);
  assert.equal(offGroove.center.haloGlow, 0);
  assert.equal(offGroove.right.tail, 0);

  // 3. Depth-separated whisper, inline ad-lib & bilingual sub-lyric routing + metadata preservation on NAIVE
  const naiveLrc = helpers.parseLrclibYamlLyricsfile(helpers.SAMPLE_NAIVE_YAML);
  const naiveLines = helpers.parseEnhancedLrc(naiveLrc);
  const naiveChunks = helpers.buildLyricChunks(naiveLines);
  const whisperChunks = naiveChunks.filter((c: any) => c.adlibOnly);
  assert.ok(whisperChunks.length >= 6, `Expected parenthesized NAIVE whisper chunks to preserve adlibOnly, got ${whisperChunks.length}`);

  for (const wc of whisperChunks.slice(0, 6)) {
    const sep = helpers.resolveLyricDepthSeparation(wc, 0, true, true);
    assert.equal(sep.isWhisper, true);
    assert.ok(sep.mainSlot === 1 || sep.mainSlot === 2, `Whisper must route to mid-depth Slot 1 or 2, never Slot 0; got ${sep.mainSlot}`);
    assert.equal(sep.cameraDamp, 0.40);
  }

  // Inline ad-lib & translation split cleanly to contrasting depth slot and opposing vertical band
  const bilingualLrc = '[00:05.00]I walked into your arms (so cold)\n[00:05.00]Tôi bước vào vòng tay bạn\n[00:09.00]Next line';
  const biLines = helpers.parseEnhancedLrc(bilingualLrc);
  const biChunks = helpers.buildLyricChunks(biLines);
  const firstBi = biChunks[0];
  assert.equal(firstBi.adlib, 'so cold');
  assert.equal(firstBi.trans, 'Tôi bước vào vòng tay bạn');

  const sepLead = helpers.resolveLyricDepthSeparation({ ...firstBi, layout: { y: 0.30 } }, 1, true, true);
  assert.equal(sepLead.isWhisper, false);
  assert.ok(sepLead.secondary, 'Expected secondary ad-lib/sub-line descriptor');
  assert.equal(sepLead.secondary.role, 'adlib');
  assert.notEqual(sepLead.secondary.slot, sepLead.mainSlot, 'Secondary layer must choose a contrasting depth slot');
  assert.ok(sepLead.secondary.y > 0.65, 'Main lyric in upper half must place secondary lyric in lower band');

  const sepTransOnly = helpers.resolveLyricDepthSeparation({ idx: 2, trans: 'Dòng dịch phụ', layout: { y: 0.72 } }, 2, true, true);
  assert.equal(sepTransOnly.secondary.role, 'trans');
  assert.equal(sepTransOnly.secondary.slot, 1);
  assert.ok(sepTransOnly.secondary.y < 0.35, 'Main lyric in lower half must place translation in upper band');

  // Disabled split restores base slot & hides secondary plane
  const sepOff = helpers.resolveLyricDepthSeparation(whisperChunks[0], 0, false, true);
  assert.equal(sepOff.isWhisper, false);
  assert.equal(sepOff.mainSlot, 0);
  assert.equal(sepOff.secondary, null);

  // 4. Local settings persistence for bpmStereoGroove & splitSubLyrics
  const ser = helpers.serializeUserSettings({ bpmStereoGroove: false, splitSubLyrics: false }, {});
  const deser = helpers.deserializeUserSettings(ser, { bpmStereoGroove: true, splitSubLyrics: true });
  assert.equal(deser.ok, true);
  assert.equal(deser.cfg.bpmStereoGroove, false);
  assert.equal(deser.cfg.splitSubLyrics, false);
});

test('23. true stereo pan, filmic bloom bounds, character chemistry, window tap & project.json v6 sync', () => {
  // 1. True dual-channel stereo pan extraction + mono graceful fallback
  const trueLeft = helpers.computeRealStereoPan(0.92, 0.24, 0.3, 0.8);
  assert.equal(trueLeft.isTrueStereo, true);
  assert.ok(trueLeft.pan < -0.45, `Left-heavy stereo signal must pan negative, got ${trueLeft.pan}`);
  const trueRight = helpers.computeRealStereoPan(0.20, 0.88, 0.8, 0.2);
  assert.equal(trueRight.isTrueStereo, true);
  assert.ok(trueRight.pan > 0.45, `Right-heavy stereo signal must pan positive, got ${trueRight.pan}`);
  const monoFallback = helpers.computeRealStereoPan(0.50, 0.50, 0.80, 0.20);
  assert.equal(monoFallback.isTrueStereo, false);
  assert.ok(monoFallback.stereoL > monoFallback.stereoR, 'Mono signal must softly blend fallback stereo nuance');
  const silent = helpers.computeRealStereoPan(0, 0, 0, 0);
  assert.equal(silent.pan, 0);

  // 2. Anti-blowout filmic highlight bloom budget
  const nightDropBloom = helpers.computeFilmicBloomParams(2.0, 2.0, 1.0, 1.2, 0.0);
  assert.ok(nightDropBloom.bloomAmt > 0.30 && nightDropBloom.bloomAmt <= 0.46, `Expected safe clamped bloom <= 0.46, got ${nightDropBloom.bloomAmt}`);
  const focusedBloom = helpers.computeFilmicBloomParams(1.0, 0.8, 0.8, 0.5, 1.0);
  const idleBloom = helpers.computeFilmicBloomParams(1.0, 0.8, 0.8, 0.5, 0.0);
  assert.ok(focusedBloom.bloomAmt < idleBloom.bloomAmt, 'Holding/focusing a character should gently tame bloom');
  assert.equal(helpers.computeFilmicBloomParams(0, 0.8, 1, 1, 0).bloomAmt, 0);

  // 3. Living 3-character kemono social chemistry & affection warmth
  const bond = helpers.createSocialBondState();
  let lastRes = null;
  let earTriggered = false;
  for (let i = 0; i < 40; i++) {
    lastRes = helpers.stepCharacterSocialBond(bond, 0.05, { holdChar: 'left', petActive: true, vocalEnv: 0.2, reducedMotion: false });
    if (lastRes.sympatheticEar === 'center') earTriggered = true;
  }
  assert.ok(bond.affection.left > 0.65, `Petting Shiro must build affection warmth, got ${bond.affection.left}`);
  assert.ok(lastRes.glanceX.center < -0.0004, 'Cinnamley should glance gently toward Shiro when Shiro is petted');
  assert.ok(lastRes.glanceX.right < -0.0003, 'Rei should glance gently toward Shiro when Shiro is petted');
  assert.equal(earTriggered, true, 'Petting a character should trigger a calm sympathetic ear perk from companion');

  // Affection decays calmly after release
  const peakAff = bond.affection.left;
  for (let i = 0; i < 40; i++) {
    helpers.stepCharacterSocialBond(bond, 0.1, { holdChar: null, petActive: false, vocalEnv: 0.75, reducedMotion: false });
  }
  assert.ok(bond.affection.left < peakAff && bond.affection.left > 0, 'Affection warmth must decay gently without snapping to 0');
  assert.ok(bond.glanceBias.left > 0.0001 && bond.glanceBias.right < -0.0001, 'Vocal swells should draw side characters gently toward Cinnamley');

  // Reduced motion suppresses social glancing & sympathetic ear triggers
  const rmBond = helpers.createSocialBondState();
  const rmRes = helpers.stepCharacterSocialBond(rmBond, 0.05, { holdChar: 'center', petActive: true, vocalEnv: 0.9, reducedMotion: true });
  assert.equal(rmRes.sympatheticEar, null);
  assert.equal(rmRes.glanceX.left, 0);

  // 4. Upper-right window glass tap hit-zone (separate from hitTestForegroundProp so Test 16 stays intact)
  assert.equal(helpers.resolveWindowPropTap(0.82, 0.20), 'window');
  assert.equal(helpers.resolveWindowPropTap(0.50, 0.50), null);
  assert.equal(helpers.resolveWindowPropTap(0.10, 0.85), null);
  assert.equal(helpers.hitTestForegroundProp(0.82, 0.20), null);

  // 5. Enum cycler for W / T shortcuts
  assert.equal(helpers.cycleEnumOption(['clear', 'rain', 'snow', 'sakura'], 'clear'), 'rain');
  assert.equal(helpers.cycleEnumOption(['clear', 'rain', 'snow', 'sakura'], 'sakura'), 'clear');
  assert.equal(helpers.cycleEnumOption(['auto', 'dawn', 'day', 'dusk', 'night'], 'night'), 'auto');

  // 6. Wallpaper Engine project.json v6 sync check
  const pj = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'project.json'), 'utf8'));
  assert.ok(pj.version >= 6, `Expected project.json version >= 6, got ${pj.version}`);
  assert.ok(String(pj.title).includes('32-Layer'), 'project.json title must reflect 32-Layer upgrade');
  const requiredProps = [
    'time_mode', 'weather_mode', 'weather_intensity', 'show_corner_clock',
    'auto_director', 'drop_show_intensity', 'bpm_stereo_groove', 'split_sub_lyrics',
    'eye_life', 'blink_speed'
  ];
  for (const key of requiredProps) {
    assert.ok(pj.general && pj.general.properties && pj.general.properties[key], `Missing project.json property: ${key}`);
  }
});

test('24. kinetic lyric karaoke sweep, circadian ink palettes, breathy whisper drift & anti-slop zero-spotlight check', () => {
  // 1. Per-word kinetic choreography: upcoming ghost preview -> active liquid fill + converging echo -> past decay -> staggered exit
  const upLead = helpers.computeWordKineticState(1.0, 2.0, 2.5, 1.0, { wordIdx: 1, wordCount: 3 });
  assert.equal(upLead.phase, 'upcoming');
  assert.equal(upLead.fillP, 0);
  assert.ok(upLead.previewAlpha >= 0.14 && upLead.previewAlpha <= 0.28, `Expected refined ghost preview alpha, got ${upLead.previewAlpha}`);

  const upWhisper = helpers.computeWordKineticState(1.0, 2.0, 2.5, 1.0, { isWhisper: true, wordIdx: 1, wordCount: 3 });
  assert.equal(upWhisper.previewAlpha, 0, 'Whispers should not show upcoming ghost preview');

  const upBgImpact = helpers.computeWordKineticState(1.0, 2.0, 2.5, 1.0, { isBgImpact: true, wordIdx: 0, wordCount: 2 });
  assert.equal(upBgImpact.previewAlpha, 0, 'Short BG impact words should not show upcoming ghost preview');

  const actEarly = helpers.computeWordKineticState(2.05, 2.0, 2.5, 1.0, { wordIdx: 0, wordCount: 3 });
  const actMid = helpers.computeWordKineticState(2.25, 2.0, 2.5, 1.0, { wordIdx: 0, wordCount: 3 });
  assert.equal(actEarly.phase, 'active');
  assert.equal(actMid.phase, 'active');
  assert.ok(actEarly.fillP > 0 && actMid.fillP > actEarly.fillP && actMid.fillP < 1, `Liquid fill must advance smoothly (${actEarly.fillP} -> ${actMid.fillP})`);
  assert.ok(actEarly.echoPx > 0 && actEarly.echoAlpha > 0 && actEarly.echoAlpha <= 0.30, 'Fresh word arrival should carry restrained editorial outline echo');
  assert.equal(actMid.echoPx, 0, 'Outline echo should converge cleanly to 0px after 0.18s');

  const pastNear = helpers.computeWordKineticState(2.6, 2.0, 2.5, 1.0, { wordIdx: 0, wordCount: 3 });
  const pastFar = helpers.computeWordKineticState(3.2, 2.0, 2.5, 1.0, { wordIdx: 0, wordCount: 3 });
  assert.equal(pastNear.phase, 'past');
  assert.equal(pastNear.fillP, 1.0);
  assert.ok(pastNear.glowDecay > pastFar.glowDecay && pastFar.glowDecay > 0, 'Past word glow must decay smoothly');

  // Staggered per-word exit: earlier word starts dispersing before later word when chunkExitP drops
  const exitW0 = helpers.computeWordKineticState(2.8, 2.0, 2.4, 0.4, { wordIdx: 0, wordCount: 3 });
  const exitW2 = helpers.computeWordKineticState(2.8, 2.4, 2.7, 0.4, { wordIdx: 2, wordCount: 3 });
  assert.notEqual(exitW0.exitAlpha, exitW2.exitAlpha, 'Multi-word exit must stagger sequentially across words');

  // Reduced motion zeroes physical motion displacements cleanly
  const rmActive = helpers.computeWordKineticState(2.04, 2.0, 2.5, 0.4, { wordIdx: 0, wordCount: 3, reducedMotion: true });
  assert.equal(rmActive.risePx, 0);
  assert.equal(rmActive.echoPx, 0);
  assert.equal(rmActive.echoAlpha, 0);
  assert.equal(rmActive.exitDriftY, 0);
  assert.equal(rmActive.overshoot, 1.0);

  // 2. Circadian-harmonized ink palettes + special word overrides
  const palDawn = helpers.resolveLyricPalette('dawn', false, 'normal');
  const palDay = helpers.resolveLyricPalette('day', false, 'normal');
  const palDusk = helpers.resolveLyricPalette('dusk', false, 'normal');
  const palNight = helpers.resolveLyricPalette('night', true, 'normal');
  assert.notEqual(palDawn.mid, palNight.mid, 'Dawn and night ink palettes must harmonize distinctly');
  assert.notEqual(palDusk.top, palDay.top, 'Dusk and day ink palettes must harmonize distinctly');
  assert.notEqual(palDawn.bot, palNight.bot, 'Dawn and night gradient bottom stops must differ');

  const palCensor = helpers.resolveLyricPalette('night', true, 'censor');
  const palOccult = helpers.resolveLyricPalette('night', true, 'occult');
  const palGlitch = helpers.resolveLyricPalette('night', true, 'glitch');
  const palImpact = helpers.resolveLyricPalette('night', true, 'impact');
  assert.notEqual(palCensor.mid, palNight.mid);
  assert.notEqual(palOccult.mid, palGlitch.mid);
  assert.equal(palImpact.top, '#ffffff');

  // 3. Breathy whisper typography drift & letter-spacing expansion
  const wStart = helpers.computeWhisperTypographyDrift(0.0, 1.0, -0.5, 'left', false);
  const wEnd = helpers.computeWhisperTypographyDrift(1.0, 1.0, -0.5, 'left', false);
  const wRight = helpers.computeWhisperTypographyDrift(0.8, 1.0, 0.6, 'right', false);
  assert.ok(wEnd.letterSpaceFactor > wStart.letterSpaceFactor, 'Whisper letter spacing should breathe open over phrase progress');
  assert.equal(Math.sign(wStart.tilt), -1);
  assert.equal(Math.sign(wRight.tilt), 1);
  assert.ok(wRight.driftX > wEnd.driftX, 'Right-sided positive stereo pan should drift right relative to left whisper');

  const wReduced = helpers.computeWhisperTypographyDrift(0.7, 2.0, 0.8, 'right', true);
  assert.equal(wReduced.driftX, 0);
  assert.equal(wReduced.driftY, 0);
  assert.equal(wReduced.letterSpaceFactor, 0.05);

  // 4. Anti-AI-slop source audit: no downward stage spotlights or drop shockwave ring clutter in index.html
  const html = loadAppSource();
  assert.ok(!html.includes('Automatic Drop Show Volumetric Stage Beams'), 'Downward stage beams must remain removed');
  assert.ok(!html.includes('dropShockwaves.push'), 'Expanding drop shockwave rings must remain removed');
});

test('25. 24-band spectrum reader, 4-zone scene trigger engine, filmic cinema director & project.json v7 sync', () => {
  // 1. 24-band spectrum extractor: silence -> strict zeros, FFT/EQ -> calibrated 4 zones + centroid
  const silentSpec = helpers.extractSpectrum24(null, new Array(14).fill(0), 1.0);
  assert.equal(silentSpec.bins.length, 24);
  assert.equal(silentSpec.zones.sub, 0);
  assert.equal(silentSpec.zones.air, 0);
  assert.equal(silentSpec.centroid, 0);

  const lowHeavyEq = [0.95, 0.90, 0.85, 0.30, 0.15, 0.10, 0.08, 0.05, 0.04, 0.03, 0.02, 0.02, 0.01, 0.01];
  const highHeavyEq = [0.02, 0.02, 0.03, 0.05, 0.06, 0.10, 0.12, 0.25, 0.45, 0.65, 0.82, 0.90, 0.92, 0.95];
  const lowSpec = helpers.extractSpectrum24(null, lowHeavyEq, 1.0);
  const highSpec = helpers.extractSpectrum24(null, highHeavyEq, 1.0);
  assert.ok(lowSpec.zones.sub > 0.7 && lowSpec.zones.sub > lowSpec.zones.air * 5, 'Low-heavy EQ should dominate sub zone');
  assert.ok(highSpec.zones.air > 0.75 && highSpec.centroid > lowSpec.centroid + 0.4, 'High-heavy EQ should shift spectral centroid upward');

  const fftArr = new Uint8Array(512);
  for (let i = 0; i < 6; i++) fftArr[i] = 240;
  const fftSpec = helpers.extractSpectrum24(fftArr, null, 1.0);
  assert.ok(fftSpec.zones.sub > 0.65, `Expected high sub zone from 512-bin FFT, got ${fftSpec.zones.sub}`);

  // 2. 4-zone spectrum trigger engine: fires each zone cleanly, routes stereo bass L/R, enforces anti-strobe cooldown
  const ts = helpers.createSpectrumTriggerState();
  // Sub-Drop trigger
  const subFire = helpers.stepSpectrumTriggerEngine(
    ts,
    { bins: lowSpec.bins, zones: { sub: 0.85, bass: 0.20, vocal: 0.15, air: 0.10 }, centroid: 0.12 },
    { energy: 0.75, kickHit: 0.85, stereoPan: 0, playing: true },
    0.033,
    { enabled: true, sensitivity: 1.0 }
  );
  assert.equal(subFire.triggeredBand, 'subDrop');
  assert.ok(subFire.recommendedShot === 'dutch_drift' || subFire.recommendedShot === 'hero_center');
  assert.equal(subFire.transitionStyle, 'whip_ease');
  assert.ok(subFire.cutCd >= 2.0, 'Global anti-strobe cut cooldown must engage after scene trigger');

  // Immediate next frame inside cooldown must NOT re-trigger
  const blocked = helpers.stepSpectrumTriggerEngine(
    ts,
    { bins: lowSpec.bins, zones: { sub: 0.95, bass: 0.90, vocal: 0.90, air: 0.90 }, centroid: 0.5 },
    { energy: 0.95, kickHit: 0.95, stereoPan: -0.8, playing: true },
    0.033,
    { enabled: true, sensitivity: 1.0 }
  );
  assert.equal(blocked.triggeredBand, null, 'Refractory cooldown must prevent rapid strobing cuts');

  // Clear cooldown & test Bass Stereo Left -> portrait_left, then Right -> portrait_right
  ts.cutCd = 0;
  ts.zoneCd.bassPunch = 0;
  ts.base.bass = 0.12;
  const bassL = helpers.stepSpectrumTriggerEngine(
    ts,
    { bins: new Array(24).fill(0.1), zones: { sub: 0.15, bass: 0.78, vocal: 0.15, air: 0.10 }, centroid: 0.28 },
    { energy: 0.65, kickHit: 0.5, stereoPan: -0.65, playing: true },
    0.033,
    { enabled: true, sensitivity: 1.0, zones: { sub: false, bass: true, vocal: true, air: true } }
  );
  assert.equal(bassL.triggeredBand, 'bassPunch');
  assert.equal(bassL.recommendedShot, 'portrait_left', 'Left stereo bass trigger must frame Shiro');

  ts.cutCd = 0;
  ts.zoneCd.bassPunch = 0;
  ts.base.bass = 0.12;
  const bassR = helpers.stepSpectrumTriggerEngine(
    ts,
    { bins: new Array(24).fill(0.1), zones: { sub: 0.15, bass: 0.78, vocal: 0.15, air: 0.10 }, centroid: 0.28 },
    { energy: 0.65, kickHit: 0.5, stereoPan: 0.65, playing: true },
    0.033,
    { enabled: true, sensitivity: 1.0 }
  );
  assert.equal(bassR.triggeredBand, 'bassPunch');
  assert.equal(bassR.recommendedShot, 'portrait_right', 'Right stereo bass trigger must frame Rei');

  // Vocal focus -> hero_center with rack_focus
  ts.cutCd = 0;
  ts.zoneCd.vocalFocus = 0;
  ts.base.vocal = 0.10;
  const vocFire = helpers.stepSpectrumTriggerEngine(
    ts,
    { bins: new Array(24).fill(0.1), zones: { sub: 0.10, bass: 0.12, vocal: 0.72, air: 0.10 }, centroid: 0.56 },
    { energy: 0.58, kickHit: 0, stereoPan: 0, playing: true },
    0.033,
    { enabled: true, sensitivity: 1.0 }
  );
  assert.equal(vocFire.triggeredBand, 'vocalFocus');
  assert.equal(vocFire.recommendedShot, 'hero_center');
  assert.equal(vocFire.transitionStyle, 'rack_focus');

  // Air shimmer -> wide with breath_open
  ts.cutCd = 0;
  ts.zoneCd.airShimmer = 0;
  ts.base.air = 0.08;
  const airFire = helpers.stepSpectrumTriggerEngine(
    ts,
    { bins: highSpec.bins, zones: { sub: 0.08, bass: 0.10, vocal: 0.10, air: 0.72 }, centroid: 0.85 },
    { energy: 0.55, kickHit: 0, stereoPan: 0, playing: true },
    0.033,
    { enabled: true, sensitivity: 1.0 }
  );
  assert.equal(airFire.triggeredBand, 'airShimmer');
  assert.equal(airFire.recommendedShot, 'wide');
  assert.equal(airFire.transitionStyle, 'breath_open');

  // 3. Cinema Director: smooth transitions, safe room bounds across all 5 shots, rack-focus DOF, shutter-breath & hold yield
  const cine = helpers.createCinemaDirectorState();
  const baseScale = 1.145;
  for (const shotId of helpers.CINEMA_SHOT_ORDER) {
    let out: any = null;
    for (let i = 0; i < 45; i++) {
      out = helpers.stepCinemaDirector(
        cine,
        null,
        null,
        { playing: true, energy: 0.5 },
        0.04,
        { enabled: true, shotMode: shotId, scopeEnabled: true, holdProgress: 0, baseScale, reducedMotion: false, timeSec: i * 0.04 }
      );
    }
    assert.equal(out.shot, shotId);
    const totalScale = baseScale + out.zoom;
    const safeLim = totalScale - 1.0;
    assert.ok(Math.abs(out.offX) < safeLim, `Shot ${shotId} offX=${out.offX} exceeds safeLim=${safeLim}`);
    assert.ok(Math.abs(out.offY) < safeLim, `Shot ${shotId} offY=${out.offY} exceeds safeLim=${safeLim}`);
    assert.ok(Math.abs(out.roll) <= 0.0155, `Shot ${shotId} roll=${out.roll} exceeds safe Dutch bound`);
    if (shotId === 'hero_center') {
      assert.ok(out.dof > 0.35, `Expected optical rack-focus DOF on hero_center, got ${out.dof}`);
      assert.ok(out.scopeMix > 0.45, `Expected anamorphic scope mix on hero_center, got ${out.scopeMix}`);
    }
  }

  // Triggered cut produces soft filmic cutBreath (>0 early, decays cleanly to 0 after 0.4s)
  const cineCut = helpers.createCinemaDirectorState();
  const cutEarly = helpers.stepCinemaDirector(
    cineCut,
    { triggeredBand: 'vocalFocus', recommendedShot: 'hero_center', transitionStyle: 'rack_focus' },
    null,
    { playing: true, energy: 0.6 },
    0.08,
    { enabled: true, shotMode: 'auto', scopeEnabled: true, holdProgress: 0, baseScale, reducedMotion: false, timeSec: 1.0 }
  );
  assert.equal(cutEarly.shot, 'hero_center');
  assert.ok(cutEarly.cutBreath > 0.05 && cutEarly.cutBreath <= 0.30, `Expected gentle shutter-breath on cut, got ${cutEarly.cutBreath}`);

  let cutSettled = cutEarly;
  for (let i = 0; i < 15; i++) {
    cutSettled = helpers.stepCinemaDirector(
      cineCut, null, null, { playing: true, energy: 0.6 }, 0.05,
      { enabled: true, shotMode: 'auto', scopeEnabled: true, holdProgress: 0, baseScale, reducedMotion: false, timeSec: 1.5 + i * 0.05 }
    );
  }
  assert.equal(cutSettled.cutBreath, 0, 'Shutter-breath must decay cleanly to 0 after transition completes');

  // Reduced motion zeroes Dutch cant cleanly
  const rmCine = helpers.createCinemaDirectorState();
  let rmOut: any = null;
  for (let i = 0; i < 30; i++) {
    rmOut = helpers.stepCinemaDirector(
      rmCine, null, null, { playing: true, energy: 0.7 }, 0.04,
      { enabled: true, shotMode: 'dutch_drift', scopeEnabled: true, holdProgress: 0, baseScale, reducedMotion: true, timeSec: i * 0.04 }
    );
  }
  assert.equal(rmOut.roll, 0, 'Reduced motion must suppress Dutch roll');

  // 4. Settings persistence & Wallpaper Engine project.json v7 sync
  const ser = helpers.serializeUserSettings(
    { cinemaMode: false, cinemaScope: false, cinemaShotMode: 'portrait_right', triggerSens: 1.45, trigSub: false, trigBass: true, trigVocal: true, trigAir: false },
    {}
  );
  const deser = helpers.deserializeUserSettings(ser, {
    cinemaMode: true, cinemaScope: true, cinemaShotMode: 'auto', triggerSens: 1.0, trigSub: true, trigBass: true, trigVocal: true, trigAir: true
  });
  assert.equal(deser.ok, true);
  assert.equal(deser.cfg.cinemaMode, false);
  assert.equal(deser.cfg.cinemaScope, false);
  assert.equal(deser.cfg.cinemaShotMode, 'portrait_right');
  assert.equal(deser.cfg.triggerSens, 1.45);
  assert.equal(deser.cfg.trigSub, false);
  assert.equal(deser.cfg.trigAir, false);

  const pj = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'project.json'), 'utf8'));
  assert.ok(pj.version >= 7, `Expected project.json version >= 7, got ${pj.version}`);
  for (const key of ['cinema_mode', 'cinema_scope', 'trigger_sensitivity']) {
    assert.ok(pj.general && pj.general.properties && pj.general.properties[key], `Missing project.json v7 property: ${key}`);
  }
});

test('26. cozy ambient soundscape mixer, drowsy night-owl companion cycle, Kemono sketch shader & project.json v8 sync', () => {
  // 1. Ambient soundscape mixer: disabled/muted yields zero; weather auto-sync & music auto-ducking work cleanly
  const offMix = helpers.computeAmbientMixTargets({ ambientEnabled: false, ambientVolume: 0.7 }, 'rain', 1.0, 0, 0.8, true, false);
  assert.equal(offMix.active, false);
  assert.equal(offMix.rain, 0);
  assert.equal(offMix.purr, 0);

  const mutedMix = helpers.computeAmbientMixTargets({ ambientEnabled: true, ambientVolume: 0.7 }, 'rain', 1.0, 0, 0.8, true, true);
  assert.equal(mutedMix.active, false);
  assert.equal(mutedMix.rain, 0);

  const baseAmbCfg = {
    ambientEnabled: true,
    ambientVolume: 0.6,
    ambientAutoWeather: true,
    ambientRain: true,
    ambientWind: true,
    ambientPurr: true,
    ambientVinyl: true
  };
  const rainQuiet = helpers.computeAmbientMixTargets(baseAmbCfg, 'rain', 1.0, 0.0, 0.0, false, false);
  const rainLoud  = helpers.computeAmbientMixTargets(baseAmbCfg, 'rain', 1.0, 0.9, 0.0, false, false);
  const snowQuiet = helpers.computeAmbientMixTargets(baseAmbCfg, 'snow', 1.0, 0.0, 0.0, false, false);
  const petQuiet  = helpers.computeAmbientMixTargets(baseAmbCfg, 'clear', 1.0, 0.0, 0.9, true, false);

  assert.equal(rainQuiet.active, true);
  assert.ok(rainQuiet.rain > 0.12, `Expected audible rain layer in rain weather, got ${rainQuiet.rain}`);
  assert.equal(snowQuiet.rain, 0, 'Rain layer should stay silent during snow when auto-weather is on');
  assert.ok(snowQuiet.wind > rainQuiet.wind, 'Snow night wind should be deeper than rain wind');
  assert.ok(rainLoud.duckFactor < 0.55 && rainLoud.rain < rainQuiet.rain * 0.65, 'Loud music must smoothly duck ambient mix');
  assert.ok(petQuiet.purr > rainQuiet.purr * 2.5 && petQuiet.purr <= 0.42, `Petting should gently swell purr within safe cap, got ${petQuiet.purr}`);

  // 2. Drowsy night-owl companion life cycle: prolonged late-night idle -> drowsy; interaction -> wakes with ear perk
  const life = helpers.createCompanionLifeState();
  let snap = helpers.stepCompanionLifeState(life, 0.05, { playing: true, pointerActive: true, hourFloat: 21, weatherMode: 'clear' });
  assert.equal(snap.mood, 'alert');
  assert.equal(snap.drowsy, 0);

  // Advance 32s of quiet late-night idle (01:30 AM)
  for (let i = 0; i < 320; i++) {
    snap = helpers.stepCompanionLifeState(life, 0.1, { playing: false, pointerActive: false, hourFloat: 1.5, weatherMode: 'rain', reducedMotion: false });
  }
  assert.equal(snap.mood, 'drowsy', `Expected drowsy after quiet late-night idle, got ${snap.mood}`);
  assert.ok(snap.drowsy > 0.55, `Expected high drowsiness, got ${snap.drowsy}`);
  assert.ok(snap.breathRate < 0.85, `Expected slower drowsy breathing, got ${snap.breathRate}`);
  assert.ok(snap.sleepyLid > 0.12 && snap.sleepyLid <= 0.32, `Expected gentle sleepy eyelids, got ${snap.sleepyLid}`);
  assert.ok(snap.earTwitch.left <= 0.045 && snap.earTwitch.center <= 0.045 && snap.earTwitch.right <= 0.045);

  // Wake up on user engagement
  const wakeSnap = helpers.stepCompanionLifeState(life, 0.05, { playing: false, pointerActive: true, hourFloat: 1.5, weatherMode: 'rain', reducedMotion: false });
  assert.ok(wakeSnap.wakePerk > 0.3, `Expected gentle ear wake-perk when waking from drowsiness, got ${wakeSnap.wakePerk}`);
  let settled = wakeSnap;
  for (let i = 0; i < 35; i++) {
    settled = helpers.stepCompanionLifeState(life, 0.05, { playing: true, pointerActive: true, hourFloat: 1.5, weatherMode: 'clear', reducedMotion: false });
  }
  assert.equal(settled.mood, 'alert');
  assert.ok(settled.drowsy < 0.05, `Expected drowsiness to clear rapidly on wake, got ${settled.drowsy}`);

  // 3. Kemono paper-sketch shader mix & persistence + project.json v8
  assert.equal(helpers.computeSketchShaderMix(0.72, true, false), 0.72);
  assert.equal(helpers.computeSketchShaderMix(0.72, false, false), 0);
  assert.equal(helpers.computeSketchShaderMix(0.72, true, true), 0);
  assert.equal(helpers.computeSketchShaderMix(1.8, true, false), 1);

  const ser = helpers.serializeUserSettings(
    { fxSketch: 0.72, ambientEnabled: true, ambientVolume: 0.62, ambientAutoWeather: false, ambientRain: false, ambientWind: true, ambientPurr: true, ambientVinyl: false },
    {}
  );
  const deser = helpers.deserializeUserSettings(ser, {
    fxSketch: 0, ambientEnabled: false, ambientVolume: 0.45, ambientAutoWeather: true, ambientRain: true, ambientWind: true, ambientPurr: true, ambientVinyl: true
  });
  assert.equal(deser.ok, true);
  assert.equal(deser.cfg.fxSketch, 0.72);
  assert.equal(deser.cfg.ambientEnabled, true);
  assert.equal(deser.cfg.ambientVolume, 0.62);
  assert.equal(deser.cfg.ambientAutoWeather, false);
  assert.equal(deser.cfg.ambientRain, false);
  assert.equal(deser.cfg.ambientVinyl, false);

  const pj = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'project.json'), 'utf8'));
  assert.equal(pj.version, 8);
  for (const key of ['fx_sketch', 'ambient_enabled', 'ambient_volume']) {
    assert.ok(pj.general && pj.general.properties && pj.general.properties[key], `Missing project.json v8 property: ${key}`);
  }
});

test('27. Test Track #3 (INTERNET PUPSTAR feat. pawcord) word sync, silence breaks, quotes, whisper layers & stutter glitch FX', () => {
  assert.equal(helpers.BUILTIN_TRACKS.length, 8, 'Expected 8 built-in test tracks');
  const pupTrack = helpers.BUILTIN_TRACKS.find((t: any) => t.id === 'pupstar');
  assert.ok(pupTrack, 'Expected built-in pupstar track in BUILTIN_TRACKS');
  assert.equal(pupTrack.index, 3);
  assert.equal(pupTrack.durationSec, 216);
  assert.equal(
    pupTrack.src,
    'assets/music/internet-pupstar.mp3'
  );
  const audioDiskPath = path.resolve(process.cwd(), pupTrack.src.replace(/^\//, ''));
  assert.ok(fs.existsSync(audioDiskPath), `Expected audio file on disk at ${audioDiskPath}`);

  // Parse YAML -> Enhanced LRC -> Lines -> Chunks
  const lrc = helpers.parseLrclibYamlLyricsfile(helpers.SAMPLE_PUPSTAR_YAML);
  assert.ok(lrc && lrc.includes('<00:08.74>Am'), 'YAML must convert to inline word-synced LRC');
  const lines = helpers.parseEnhancedLrc(lrc);
  assert.ok(lines.length >= 100, `Expected >= 100 parsed lines for INTERNET PUPSTAR, got ${lines.length}`);

  // Check strictly monotonic word timestamps & full word-level sync coverage
  assert.ok(lines.every((ln: any) => ln.syncMode === 'word'), 'Every line in Test Track #3 must preserve word-level sync');

  for (const l of lines) {
    assert.ok(Array.isArray(l.words) && l.words.length >= 1);
    for (let i = 1; i < l.words.length; i++) {
      assert.ok(
        l.words[i].start > l.words[i - 1].start,
        `Non-increasing word timestamps in "${l.text}": ${l.words[i - 1].start} -> ${l.words[i].start}`
      );
    }
  }

  // Silence break after intro hook (15.65s..27.32s) so lyric clears during instrumental drop
  assert.ok(lrc.includes('[00:15.65]'), 'Empty break line at 15650ms must emit [00:15.65] silence marker');
  assert.ok(lrc.includes('[03:29.86]'), 'Trailing break line at 209860ms must emit [03:29.86] silence marker');
  const dropLine = lines.find((l: any) => Math.abs(l.start - 12.26) < 0.05);
  assert.ok(dropLine, 'Expected intro line at 00:12.26');
  assert.ok(dropLine.end <= 15.70, `Intro playlists line must end before instrumental drop, got end=${dropLine.end}`);

  // Quoted YAML lines unescape cleanly
  const lineText = (l: any) => l.words.map((w: any) => w.text).join(' ');
  const rymLine = lines.find((l: any) => lineText(l).includes('Rate Your Music'));
  const quoteLine = lines.find((l: any) => lineText(l).includes("You're better than them all!"));
  assert.ok(rymLine && lineText(rymLine).includes('"Rate Your Music"'), 'Double-quoted title should preserve quotes cleanly');
  assert.ok(quoteLine && !lineText(quoteLine).includes("''"), 'Escaped apostrophe in single-quoted YAML must unescape to single quote');

  // Chunks preserve whisper/adlib depth layering & clear cleanly during the 0:20 instrumental drop
  const chunks = helpers.buildLyricChunks(lines);
  const midDrop = chunks.filter((c: any) => c.start <= 20.0 && c.end >= 20.0);
  assert.equal(midDrop.length, 0, 'Instrumental drop at 0:20 must have zero active lyric chunks');
  const whisperChunks = chunks.filter((c: any) => c.adlibOnly);
  assert.ok(whisperChunks.length >= 10, `Expected >= 10 parenthesized whisper/hook chunks, got ${whisperChunks.length}`);

  // Stutter tokens classify as glitch; profanity classifies as censor
  for (const w of ['i-i-internet', 'a-a-a-a-artist', 'p-p-p-playlists', 'f-f-f-favourite', 'I-I-I\'ll', 'pup-']) {
    assert.equal(helpers.classifySpecialWordEffect(w), 'glitch', `Expected "${w}" to classify as glitch`);
  }
  assert.equal(helpers.classifySpecialWordEffect('whore,'), 'censor');
  assert.equal(helpers.classifySpecialWordEffect('shit'), 'censor');

  // Intro sample & echo word-sync lines match real audio
  assert.ok(lrc.includes("<00:00.85>(Don't <00:01.08>you <00:01.28>worry)"), 'Expected opening intro line at 00:00.85');
  assert.ok(lrc.includes('[00:02.45]'), 'Expected clean silence break after intro sample');
  assert.ok(lrc.includes('<00:10.62>(artist,'), 'Expected intro artist echo at 00:10.62');

  // Uploaded filename cleanup & built-in word-sync auto-matching
  assert.equal(
    helpers.cleanUploadedAudioFilename('fur_trash__pawcord__Miko_Kaila_-_INTERNET_PUPSTAR__feat._pawcord___1__b83f7d0a.mp3'),
    'fur trash pawcord Miko Kaila - INTERNET PUPSTAR feat. pawcord'
  );
  const matchedPup = helpers.matchBuiltinTrackByTitle('fur_trash__pawcord__Miko_Kaila_-_INTERNET_PUPSTAR__feat._pawcord___1__b83f7d0a.mp3');
  assert.ok(matchedPup && matchedPup.id === 'pupstar', 'Uploaded INTERNET PUPSTAR mp3 must auto-match built-in word-sync');
  assert.equal(helpers.matchBuiltinTrackByTitle('Some Random Unrelated Song.mp3'), null);

  // Settings persistence round-trips activeBuiltinTrackId = 'pupstar' (also default fallback)
  const ser = helpers.serializeUserSettings({}, { activeBuiltinTrackId: 'pupstar' });
  const deser = helpers.deserializeUserSettings(ser, {});
  assert.equal(deser.ok, true);
  assert.equal(deser.activeBuiltinTrackId, 'pupstar');
});

test('28. Optical Camera Motion Blur & Cinematic Anamorphic Film Pipeline + Persistence + project.json', () => {
  // 1. Camera motion blur: first frame initializes with zero spike
  const mb = helpers.createCameraMotionBlurState();
  const f0 = helpers.stepCameraMotionBlur(
    mb,
    { offX: 0.05, offY: -0.02, scale: 1.15, roll: 0.01, kickHit: 0, dropIntensity: 0, cutBreath: 0 },
    0.016,
    { strength: 1.0, filtersMaster: true, reducedMotion: false, holdProgress: 0 }
  );
  assert.equal(f0.velX, 0);
  assert.equal(f0.velY, 0);
  assert.equal(f0.velZoom, 0);
  assert.equal(f0.mag, 0);

  // 2. Whip-pan + zoom + roll + kick impulse drives bounded directional & radial motion blur
  const f1 = helpers.stepCameraMotionBlur(
    mb,
    { offX: 0.09, offY: 0.01, scale: 1.19, roll: 0.02, kickHit: 0.85, dropIntensity: 0.5, cutBreath: 0.25 },
    0.016,
    { strength: 1.25, filtersMaster: true, reducedMotion: false, holdProgress: 0 }
  );
  assert.ok(f1.velX < -0.004 && Math.abs(f1.velX) <= 0.032, `Unexpected velX: ${f1.velX}`);
  assert.ok(f1.velY < -0.004 && Math.abs(f1.velY) <= 0.032, `Unexpected velY: ${f1.velY}`);
  assert.ok(Math.abs(f1.velZoom) <= 0.036, `velZoom exceeded safety clamp: ${f1.velZoom}`);
  assert.ok(Math.abs(f1.velRoll) <= 0.028, `velRoll exceeded safety clamp: ${f1.velRoll}`);
  assert.ok(f1.mag > 0.25 && f1.mag <= 1.5, `Expected noticeable motion blur magnitude, got ${f1.mag}`);

  // 3. Reduced motion dampens motion blur strongly
  const mbRm = helpers.createCameraMotionBlurState();
  helpers.stepCameraMotionBlur(mbRm, { offX: 0, offY: 0, scale: 1.15, roll: 0 }, 0.016, { strength: 1.25, reducedMotion: true });
  const rmStep = helpers.stepCameraMotionBlur(mbRm, { offX: 0.04, offY: 0.03, scale: 1.19, roll: 0.01, kickHit: 0.85 }, 0.016, { strength: 1.25, reducedMotion: true });
  assert.ok(rmStep.mag < f1.mag * 0.5, `Expected reducedMotion to dampen blur (${rmStep.mag} vs ${f1.mag})`);

  // 4. Stationary frames settle cleanly back toward zero
  let settled = f1;
  for (let i = 0; i < 60; i++) {
    settled = helpers.stepCameraMotionBlur(
      mb,
      { offX: 0.09, offY: 0.01, scale: 1.19, roll: 0.02, kickHit: 0, dropIntensity: 0, cutBreath: 0 },
      0.016,
      { strength: 1.25, filtersMaster: true, reducedMotion: false, holdProgress: 0 }
    );
  }
  assert.ok(settled.mag < 0.02, `Expected motion blur to settle smoothly on idle frames, got ${settled.mag}`);

  // 5. Disabled master filter zeroes motion blur and cinematic pipeline
  const offCine = helpers.computeCinematicPipelineParams(1.35, { filtersMaster: false, nightFactor: 1, drop: 0.8, cinemaScope: true });
  assert.equal(offCine.active, false);
  assert.equal(offCine.mix, 0);
  assert.equal(offCine.anamorphicFlare, 0);
  assert.equal(offCine.scopeFloor, 0);

  // 6. Cinematic preset values produce rich filmic mix, anamorphic flare, and 2.39:1 scope floor
  const onCine = helpers.computeCinematicPipelineParams(1.35, { filtersMaster: true, nightFactor: 0.9, drop: 0.5, cutBreath: 0.2, cinemaScope: true });
  assert.equal(onCine.active, true);
  assert.ok(onCine.mix > 1.0 && onCine.mix <= 1.6, `Expected strong cinematic mix, got ${onCine.mix}`);
  assert.ok(onCine.anamorphicFlare > 0.4 && onCine.anamorphicFlare <= 0.85, `Expected anamorphic flare, got ${onCine.anamorphicFlare}`);
  assert.ok(onCine.scopeFloor > 0.5 && onCine.scopeFloor <= 0.84, `Expected 2.39:1 scope floor in cinematic mode, got ${onCine.scopeFloor}`);

  const noScopeCine = helpers.computeCinematicPipelineParams(1.35, { filtersMaster: true, nightFactor: 0.9, cinemaScope: false });
  assert.equal(noScopeCine.scopeFloor, 0);

  // 7. Persistence round-trips fxMotionBlur, fxCinematic, and activeFxPreset = 'cinematic'
  const ser = helpers.serializeUserSettings(
    { fxMotionBlur: 1.25, fxCinematic: 1.35 },
    { activeFxPreset: 'cinematic' }
  );
  const deser = helpers.deserializeUserSettings(ser, { fxMotionBlur: 0.75, fxCinematic: 0.65 });
  assert.equal(deser.ok, true);
  assert.equal(deser.cfg.fxMotionBlur, 1.25);
  assert.equal(deser.cfg.fxCinematic, 1.35);
  assert.equal(deser.activeFxPreset, 'cinematic');

  // 8. project.json exposes Wallpaper Engine sliders for Motion Blur & Cinematic
  const pj = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'project.json'), 'utf8'));
  assert.ok(pj.general.properties.fx_motion_blur, 'Missing project.json property fx_motion_blur');
  assert.ok(pj.general.properties.fx_cinematic, 'Missing project.json property fx_cinematic');
});

test('29. 35mm Cinema Film Looks, Anamorphic Oval Bokeh Face-Safety, Gate Weave, Rack Focus & project.json', () => {
  // 1. All 4 film stock LUT profiles resolve cleanly and unknown ids fall back safely to anime
  for (const id of ['anime', 'kodak', 'fuji', 'noir']) {
    const p = helpers.getCinemaLookProfile(id);
    assert.equal(p.id, id);
    assert.equal(p.shadowTint.length, 3);
    assert.equal(p.hiTint.length, 3);
    assert.equal(p.flareTint.length, 3);
    assert.ok(p.bokehRgb.length >= 3);
  }
  assert.equal(helpers.getCinemaLookProfile('invalid_stock').id, 'anime');
  assert.ok(helpers.getCinemaLookProfile('noir').sat < 0.80, 'Noir look must desaturate moodily');
  assert.ok(helpers.getCinemaLookProfile('kodak').hiTint[0] > 1.06, 'Kodak 2383 must have warm amber highlights');

  // 2. Upgraded cinematic pipeline exposes bokehAlpha, shaftAlpha, gateWeaveAmp, rackFocus, letterboxAlpha
  const cineKodak = helpers.computeCinematicPipelineParams(1.35, {
    filtersMaster: true,
    nightFactor: 0.9,
    drop: 0.4,
    vocal: 0.6,
    cutBreath: 0.7,
    cinemaScope: true,
    cinemaLook: 'kodak',
    reducedMotion: false
  });
  assert.equal(cineKodak.lookId, 'kodak');
  assert.ok(cineKodak.bokehAlpha > 0.3 && cineKodak.bokehAlpha <= 0.82);
  assert.ok(cineKodak.shaftAlpha > 0.3 && cineKodak.shaftAlpha <= 0.68);
  assert.ok(cineKodak.gateWeaveAmp > 0 && cineKodak.gateWeaveAmp <= 0.00055);
  assert.ok(cineKodak.rackFocus > 0.4 && cineKodak.rackFocus <= 0.75);
  assert.ok(cineKodak.letterboxAlpha >= 0.92 && cineKodak.letterboxAlpha <= 0.96);

  // 3. Reduced motion disables gate weave and dampens bokeh gently
  const cineRm = helpers.computeCinematicPipelineParams(1.35, {
    filtersMaster: true,
    nightFactor: 0.9,
    cinemaLook: 'fuji',
    reducedMotion: true
  });
  assert.equal(cineRm.gateWeaveAmp, 0, 'reducedMotion must disable 35mm gate weave');
  assert.ok(cineRm.bokehAlpha < cineKodak.bokehAlpha);

  // 4. Anamorphic bokeh orbs use vertical 1.38:1 oval ratio and NEVER overlap center character face zone
  const orbs = helpers.computeAnamorphicBokehOrbs(12.5, cineKodak, { reducedMotion: false, bass: 0.5, vocal: 0.4 });
  assert.equal(orbs.length, 10);
  for (const orb of orbs) {
    assert.ok(Math.abs(orb.ry / orb.rx - 1.38) < 0.01, `Expected 1.38:1 anamorphic oval ratio, got ${orb.ry / orb.rx}`);
    const inFaceBox = orb.u > 0.18 && orb.u < 0.82 && orb.v > 0.24 && orb.v < 0.72;
    assert.equal(inFaceBox, false, `Anamorphic bokeh orb (${orb.u.toFixed(2)}, ${orb.v.toFixed(2)}) overlapped center character face zone`);
  }
  const orbsRm = helpers.computeAnamorphicBokehOrbs(12.5, cineRm, { reducedMotion: true });
  assert.equal(orbsRm.length, 6, 'reducedMotion should reduce bokeh orb count');

  // 5. Persistence round-trips cinemaLook and rejects invalid enum values
  const ser = helpers.serializeUserSettings({ cinemaLook: 'kodak', fxCinematic: 1.4 });
  const deser = helpers.deserializeUserSettings(ser, { cinemaLook: 'anime', fxCinematic: 0.65 });
  assert.equal(deser.ok, true);
  assert.equal(deser.cfg.cinemaLook, 'kodak');
  const badDeser = helpers.deserializeUserSettings(JSON.stringify({ v: 1, cfg: { cinemaLook: 'cyberpunk999' } }), { cinemaLook: 'anime' });
  assert.equal(badDeser.cfg.cinemaLook, 'anime');

  // 6. project.json exposes cinema_look combo property
  const pj = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'project.json'), 'utf8'));
  assert.ok(pj.general.properties.cinema_look, 'Missing project.json property cinema_look');
  assert.equal(pj.general.properties.cinema_look.type, 'combo');
  assert.equal(pj.general.properties.cinema_look.options.length, 7);
});

test('30. Embedded Audio Cover Art Extraction (3 real MP3s + MP4), Track-Change Intro, Gimbal Camera & Focal Motion Blur', () => {
  // 1. Extract real embedded ID3v2 APIC cover art from all 3 bundled MP3 tracks on disk
  const bundledTracks = [
    { file: 'assets/SPARKLEWOLF RADIO - Spellcaster!.mp3', expectedMime: 'image/jpeg', magic: [0xFF, 0xD8, 0xFF] },
    { file: 'assets/music/naive.mp3', expectedMime: 'image/png', magic: [0x89, 0x50, 0x4E, 0x47] },
    { file: 'assets/music/internet-pupstar.mp3', expectedMime: 'image/jpeg', magic: [0xFF, 0xD8, 0xFF] },
  ];
  for (const item of bundledTracks) {
    const abs = path.resolve(process.cwd(), item.file);
    assert.ok(fs.existsSync(abs), `Missing bundled MP3: ${abs}`);
    const buf = fs.readFileSync(abs);
    const art = helpers.extractEmbeddedAudioCover(new Uint8Array(buf.buffer, buf.byteOffset, Math.min(buf.byteLength, 1024 * 1024)));
    assert.ok(art, `Expected embedded cover art in ${item.file}`);
    assert.equal(art.mime, item.expectedMime, `Unexpected MIME for ${item.file}: ${art.mime}`);
    assert.ok(art.size > 1000, `Expected real image payload > 1KB in ${item.file}, got ${art.size}`);
    for (let i = 0; i < item.magic.length; i++) {
      assert.equal(art.bytes[i], item.magic[i], `Magic byte mismatch at index ${i} for ${item.file}`);
    }
  }

  // Malformed / empty / non-audio buffers return null safely without throwing
  assert.equal(helpers.extractEmbeddedAudioCover(null), null);
  assert.equal(helpers.extractEmbeddedAudioCover(new Uint8Array(10)), null);
  assert.equal(helpers.extractEmbeddedAudioCover(new Uint8Array([0x00, 0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88, 0x99, 0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF])), null);

  // Synthetic MP4/M4A covr->data PNG box parses cleanly
  const pngStub = new Uint8Array(80);
  pngStub.set([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], 0);
  const dataBoxSize = 16 + pngStub.length;
  const mp4Buf = new Uint8Array(24 + dataBoxSize);
  mp4Buf.set([0x00, 0x00, 0x00, 0x10, 0x66, 0x74, 0x79, 0x70], 0); // ftyp
  mp4Buf.set([0x63, 0x6F, 0x76, 0x72], 12); // covr
  mp4Buf[16] = (dataBoxSize >>> 24) & 0xFF;
  mp4Buf[17] = (dataBoxSize >>> 16) & 0xFF;
  mp4Buf[18] = (dataBoxSize >>> 8) & 0xFF;
  mp4Buf[19] = dataBoxSize & 0xFF;
  mp4Buf.set([0x64, 0x61, 0x74, 0x61], 20); // data
  mp4Buf.set(pngStub, 32);
  const mp4Art = helpers.extractEmbeddedAudioCover(mp4Buf);
  assert.ok(mp4Art && mp4Art.mime === 'image/png' && mp4Art.size >= 64, 'Expected MP4 covr PNG extraction to succeed');

  // 2. Cinematic Track-Change Intro lifecycle (in -> hold -> out -> idle) + dolly & shutter pulse + reducedMotion
  const intro = helpers.createTrackIntroState();
  assert.equal(helpers.stepTrackIntro(intro, 0.016).active, false);

  helpers.triggerTrackIntro(intro, { title: 'NAIVE', artist: 'fur:trash', eyebrow: 'TRACK 02 / 03 · 35MM' });
  const early = helpers.stepTrackIntro(intro, 0.14, { reducedMotion: false, holdProgress: 0 });
  assert.equal(early.active, true);
  assert.equal(early.phase, 'in');
  assert.ok(early.cardAlpha > 0.3 && early.cardAlpha <= 1.0);
  assert.ok(early.camZoomOffset < -0.01, `Expected intro dolly zoom offset, got ${early.camZoomOffset}`);
  assert.ok(Math.abs(early.blurVelX) > 0.005 && early.blurVelZoom > 0.005, 'Expected intro directional shutter blur sweep');
  assert.ok(early.scopeBoost > 0.15, 'Expected subtle 2.39:1 scope emphasis during track intro');

  // Advance to hold phase
  let holdSnap = early;
  for (let i = 0; i < 20; i++) holdSnap = helpers.stepTrackIntro(intro, 0.05, { reducedMotion: false, holdProgress: 0 });
  assert.equal(holdSnap.phase, 'hold');
  assert.equal(holdSnap.cardAlpha, 1);
  assert.equal(holdSnap.blurVelX, 0, 'Intro shutter blur sweep must clear cleanly once in hold phase');

  // Holding a character yields the intro card smoothly
  const yielded = helpers.stepTrackIntro(intro, 0.016, { reducedMotion: false, holdProgress: 1.0 });
  assert.equal(yielded.cardAlpha, 0, 'Track intro card must yield completely when holding on a character');

  // Finish lifecycle cleanly back to idle
  let endSnap = yielded;
  for (let i = 0; i < 80; i++) endSnap = helpers.stepTrackIntro(intro, 0.05, { reducedMotion: false, holdProgress: 0 });
  assert.equal(endSnap.active, false);
  assert.equal(endSnap.phase, 'idle');

  // Reduced motion disables intro shutter blur & lateral pan/roll
  const rmIntro = helpers.createTrackIntroState();
  helpers.triggerTrackIntro(rmIntro, { title: 'Spellcaster!', artist: 'SPARKLEWOLF RADIO' }, { reducedMotion: true });
  const rmSnap = helpers.stepTrackIntro(rmIntro, 0.14, { reducedMotion: true, holdProgress: 0 });
  assert.equal(rmSnap.blurVelX, 0);
  assert.equal(rmSnap.blurVelZoom, 0);
  assert.equal(rmSnap.camPanX, 0);
  assert.equal(rmSnap.camRoll, 0);

  // 3. Upgraded Cinema Gimbal Camera produces non-zero physical pan velocity on cuts & slow Steadicam push-in
  const cine = helpers.createCinemaDirectorState();
  const cutStep = helpers.stepCinemaDirector(
    cine,
    { triggeredBand: 'bassPunch', recommendedShot: 'portrait_left', transitionStyle: 'whip_ease' },
    null,
    { playing: true, energy: 0.7 },
    0.05,
    { enabled: true, shotMode: 'auto', scopeEnabled: true, holdProgress: 0, baseScale: 1.145, reducedMotion: false, timeSec: 2.0 }
  );
  assert.equal(cutStep.shot, 'portrait_left');
  assert.ok(cutStep.panSpeed > 0.05, `Expected physical gimbal panSpeed > 0.05 on whip_ease cut, got ${cutStep.panSpeed}`);

  // 4. Upgraded Focal-Protected Motion Blur responds to track-intro shutter velocity & protects focused faces
  const mb = helpers.createCameraMotionBlurState();
  helpers.stepCameraMotionBlur(mb, { offX: 0, offY: 0, scale: 1.15, roll: 0 }, 0.016, { strength: 1.0, filtersMaster: true });
  const introBlur = helpers.stepCameraMotionBlur(
    mb,
    { offX: 0, offY: 0, scale: 1.15, roll: 0, introVelX: 0.016, introVelZoom: 0.014, cinemaPanSpeed: 0.6, cinemaDof: 0.5 },
    0.016,
    { strength: 1.1, filtersMaster: true, reducedMotion: false, holdProgress: 0 }
  );
  assert.ok(introBlur.mag > 0.25, `Expected intro shutter velocity to drive motion blur mag, got ${introBlur.mag}`);
  assert.ok(introBlur.focalProtect > 0.58 && introBlur.focalProtect <= 0.95, `Expected focal protection during close-up DOF, got ${introBlur.focalProtect}`);
  assert.ok(introBlur.shutterChroma > 0.05 && introBlur.shutterChroma <= 0.48, `Expected velocity-coupled shutter chroma dispersion, got ${introBlur.shutterChroma}`);

  // Reduced motion zeroes shutterChroma cleanly
  const mbRm = helpers.createCameraMotionBlurState();
  helpers.stepCameraMotionBlur(mbRm, { offX: 0, offY: 0, scale: 1.15, roll: 0 }, 0.016, { strength: 1.0, reducedMotion: true });
  const rmBlur = helpers.stepCameraMotionBlur(mbRm, { offX: 0.03, offY: 0, scale: 1.18, roll: 0.01 }, 0.016, { strength: 1.0, reducedMotion: true });
  assert.equal(rmBlur.shutterChroma, 0, 'reducedMotion must disable optical shutter chromatic fringe');
});

test('31. Verse-Reactive Environment Morphing Engine (6 Realms, Stanza/Drop/Instrumental Transitions, Blending & Persistence)', () => {
  // 1. Validate all 6 curated Kemono atmospheric realms
  assert.equal(helpers.VERSE_ENVIRONMENTS.length, 6, 'Expected 6 curated verse environments');
  const validWeathers = new Set(['clear', 'rain', 'snow', 'sakura']);
  const validPhases = new Set(['dawn', 'day', 'dusk', 'night']);
  const validLooks = new Set(['anime', 'kodak', 'fuji', 'noir']);
  const seenIds = new Set<string>();
  for (const env of helpers.VERSE_ENVIRONMENTS) {
    assert.ok(!seenIds.has(env.id), `Duplicate verse environment id: ${env.id}`);
    seenIds.add(env.id);
    assert.ok(validWeathers.has(env.weatherMode), `Invalid weatherMode ${env.weatherMode}`);
    assert.ok(validPhases.has(env.timePhase), `Invalid timePhase ${env.timePhase}`);
    assert.ok(validLooks.has(env.cinemaLook), `Invalid cinemaLook ${env.cinemaLook}`);
    assert.ok(env.nightFactor >= 0 && env.nightFactor <= 1);
    assert.ok(env.starVisibility >= 0 && env.starVisibility <= 1);
    for (const arr of [env.skyTint, env.rayTint, env.shadowTint, env.hiTint]) {
      assert.equal(arr.length, 3);
      for (const c of arr) {
        assert.ok(c >= 0.35 && c <= 1.12, `Tint channel out of safe bounds: ${c}`);
      }
    }
  }

  // 2. Idle paused state stays calm with overrideWeight=0 so user's manual sky isn't overridden before play/cycle
  const st = helpers.createVerseEnvironmentState();
  const idleSnap = helpers.stepVerseEnvironmentDirector(st, { playing: false }, 0.05, { enabled: true });
  assert.equal(idleSnap.active, false);
  assert.equal(idleSnap.overrideWeight, 0);
  assert.equal(idleSnap.env.id, 'starlight_clear');

  // 3. Stanza break after >= 12s dwell cleanly advances Verse 1 -> Verse 2 (sunset_sakura)
  let snap = idleSnap;
  for (let i = 0; i < 130; i++) {
    snap = helpers.stepVerseEnvironmentDirector(
      st,
      { playing: true, section: 'calm', lyricGapSec: 0, hasLyric: true, lineKey: 'v1:line1', hasLyricsLoaded: true },
      0.1,
      { enabled: true }
    );
  }
  assert.equal(snap.active, true);
  assert.ok(snap.overrideWeight > 0.95, `Expected overrideWeight to ramp near 1.0 during playback, got ${snap.overrideWeight}`);
  assert.equal(snap.verseNumber, 1);

  // Stanza gap >= 2.2s followed by Verse 2 opening lyric
  helpers.stepVerseEnvironmentDirector(
    st,
    { playing: true, section: 'calm', lyricGapSec: 2.6, hasLyric: false, lineKey: '', hasLyricsLoaded: true },
    0.1,
    { enabled: true }
  );
  const v2Snap = helpers.stepVerseEnvironmentDirector(
    st,
    { playing: true, section: 'calm', lyricGapSec: 0, hasLyric: true, lineKey: 'v2:line1', hasLyricsLoaded: true },
    0.1,
    { enabled: true }
  );
  assert.equal(v2Snap.changed, true);
  assert.equal(v2Snap.reason, 'verse_stanza');
  assert.equal(v2Snap.verseNumber, 2);
  assert.equal(v2Snap.env.id, 'sunset_sakura');
  assert.equal(v2Snap.env.weatherMode, 'sakura');
  assert.equal(v2Snap.env.cinemaLook, 'kodak');

  // Transition pulse peaks smoothly and settles to 0
  let midTrans = v2Snap;
  for (let i = 0; i < 6; i++) {
    midTrans = helpers.stepVerseEnvironmentDirector(st, { playing: true, section: 'calm', hasLyric: true, lineKey: 'v2:line1', hasLyricsLoaded: true }, 0.1, { enabled: true });
  }
  assert.ok(midTrans.transitionPulse > 0.55 && midTrans.transitionPulse <= 1.0, `Expected smooth transitionPulse, got ${midTrans.transitionPulse}`);
  assert.ok(midTrans.camZoomDrift < 0 && midTrans.camZoomDrift >= -0.02);

  // 4. Section drop after >= 14s dwell shifts into neon_storm cleanly
  for (let i = 0; i < 150; i++) {
    helpers.stepVerseEnvironmentDirector(st, { playing: true, section: 'build', hasLyric: true, lineKey: 'v2:line1', hasLyricsLoaded: true }, 0.1, { enabled: true });
  }
  const dropSnap = helpers.stepVerseEnvironmentDirector(st, { playing: true, section: 'drop_show', hasLyric: false, lineKey: '', hasLyricsLoaded: true }, 0.1, { enabled: true });
  assert.equal(dropSnap.changed, true);
  assert.equal(dropSnap.reason, 'section_drop');
  assert.equal(dropSnap.env.id, 'neon_storm');

  // 5. Instrumental fallback (no lyrics) cycles automatically after >= 24s on downbeat
  const instSt = helpers.createVerseEnvironmentState();
  let instSnap: any = null;
  for (let i = 0; i < 250; i++) {
    instSnap = helpers.stepVerseEnvironmentDirector(
      instSt,
      { playing: true, section: 'calm', hasLyricsLoaded: false, barBeat: i === 245 ? 0 : 2 },
      0.1,
      { enabled: true }
    );
    if (instSnap.changed) break;
  }
  assert.ok(instSnap && instSnap.changed, 'Expected instrumental track to auto-cycle verse environment after >= 24s');
  assert.equal(instSnap.reason, 'instrumental_cycle');

  // 6. Manual cycle + reset + blendAtmosphereWithVerse safety bounds
  const manSt = helpers.createVerseEnvironmentState();
  const cycled = helpers.cycleVerseEnvironment(manSt, 1);
  assert.equal(cycled.id, 'sunset_sakura');
  assert.equal(manSt.verseNumber, 2);
  let manSnap = helpers.stepVerseEnvironmentDirector(manSt, { playing: false }, 0.1, { enabled: true });
  for (let i = 0; i < 4; i++) {
    manSnap = helpers.stepVerseEnvironmentDirector(manSt, { playing: false }, 0.1, { enabled: true });
  }
  assert.equal(manSnap.active, true);
  assert.ok(manSnap.overrideWeight > 0.5);

  const baseAtmos = helpers.computeCircadianAtmosphere(23.0, 'night');
  const blended = helpers.blendAtmosphereWithVerse(baseAtmos, { ...manSnap, overrideWeight: 1.0 });
  assert.equal(blended.phase, 'dusk');
  assert.equal(blended.label, 'Hoàng Hôn Sakura');
  assert.ok(blended.skyTint[0] >= 0.35 && blended.skyTint[0] <= 1.12);
  assert.ok(blended.nightFactor >= 0 && blended.nightFactor <= 1);

  // Disabled releases overrideWeight cleanly
  let offSnap = manSnap;
  for (let i = 0; i < 30; i++) {
    offSnap = helpers.stepVerseEnvironmentDirector(manSt, { playing: true }, 0.1, { enabled: false });
  }
  assert.equal(offSnap.active, false);
  assert.ok(offSnap.overrideWeight < 0.02);

  // 7. Reset + Settings persistence + project.json sync
  const resetEnv = helpers.resetVerseEnvironmentState(manSt, 3, true);
  assert.equal(resetEnv.id, 'winter_moon');
  assert.equal(manSt.verseNumber, 1);

  const ser = helpers.serializeUserSettings({ verseEnv: false }, {});
  const deser = helpers.deserializeUserSettings(ser, { verseEnv: true });
  assert.equal(deser.ok, true);
  assert.equal(deser.cfg.verseEnv, false);

  const pj = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'project.json'), 'utf8'));
  assert.equal(pj.version, 8);
  assert.ok(pj.general && pj.general.properties && pj.general.properties.verse_env, 'Missing project.json property: verse_env');
});

test('32. Offline Audio Structure Pre-Scanner (Im Drum, Drop, Verse 1/2, Sub-verse, External JSON & Director Integration)', () => {
  // 1. Synthesize a realistic 76s multi-section mono PCM waveform at 16 kHz:
  //    0..8s   Intro (soft synth pad, no drums)
  //    8..24s  Verse 1 (steady groove + light kick + vocal mid)
  //   24..34s  Sub-verse / Pre-chorus (rising vocal + busier pulse)
  //   34..38.5s Im Drum (drum cutout! vocal/pad only, zero kick/snare)
  //   38.5..52s Drop (heavy sub-bass + loud 4-on-the-floor kick + crisp snare)
  //   52..68s  Verse 2 (medium steady groove)
  //   68..76s  Outro (fading gentle pad)
  const sr = 16000;
  const dur = 76;
  const pcm = new Float32Array(sr * dur);
  const twoPi = Math.PI * 2;
  for (let i = 0; i < pcm.length; i++) {
    const t = i / sr;
    const beatFrac = (t * 2.0) % 1.0; // 120 BPM
    const kickEnv = Math.exp(-beatFrac * 18.0);
    const kickWave = Math.sin(twoPi * (55 + 45 * kickEnv) * beatFrac) * kickEnv;
    const snareFrac = ((t * 2.0) + 0.5) % 1.0;
    const snareEnv = Math.exp(-snareFrac * 24.0);
    const snareWave = Math.sin(twoPi * 3600 * t) * snareEnv;
    const vocalMid = Math.sin(twoPi * 620 * t) * 0.6 + Math.sin(twoPi * 940 * t) * 0.4;

    let s = 0;
    if (t < 8) {
      // Intro
      s = vocalMid * 0.14;
    } else if (t < 24) {
      // Verse 1
      s = vocalMid * 0.24 + kickWave * 0.34 + snareWave * 0.16;
    } else if (t < 34) {
      // Sub-verse (slightly lifted mid + rhythm before drum cutout)
      const lift = (t - 24) / 10;
      s = vocalMid * (0.30 + lift * 0.08) + kickWave * (0.42 + lift * 0.10) + snareWave * 0.24;
    } else if (t < 38.5) {
      // IM DRUM (drums completely muted! pure mid vocal/pad tension)
      s = vocalMid * 0.22;
    } else if (t < 52) {
      // DROP (massive sub + kick + snare + full loudness)
      s = Math.sin(twoPi * 68 * t) * 0.45 + kickWave * 0.78 + snareWave * 0.46 + vocalMid * 0.36;
    } else if (t < 68) {
      // Verse 2
      s = vocalMid * 0.24 + kickWave * 0.34 + snareWave * 0.18;
    } else {
      // Outro
      const fade = Math.max(0, 1 - (t - 68) / 8);
      s = vocalMid * 0.16 * fade;
    }
    pcm[i] = Math.max(-1, Math.min(1, s));
  }

  const fakeLyrics = [
    { start: 8.2, end: 14.0, text: 'Verse 1 line A' },
    { start: 14.5, end: 21.0, text: 'Verse 1 line B' },
    { start: 24.2, end: 33.5, text: 'Sub-verse pre-chorus line' },
    { start: 34.4, end: 38.0, text: 'Drum cutout whisper' },
    { start: 52.5, end: 66.0, text: 'Verse 2 line A' },
  ];

  const t0 = performance.now();
  const envData = helpers.extractAudioBandEnvelopesFromPcm(pcm, sr, { frameSec: 0.20 });
  const structMap = helpers.analyzeSongStructureFromEnvelopes(envData, fakeLyrics, { trackSeed: 0 });
  const elapsedMs = performance.now() - t0;

  assert.ok(elapsedMs < 350, `Expected offline pre-scan to be ultra-fast (<350ms), took ${elapsedMs.toFixed(1)}ms`);
  assert.equal(structMap.source, 'offline_scan');
  assert.ok(structMap.sections.length >= 5, `Expected >= 5 sections, got ${structMap.sections.length}`);

  // Verify exact key musical landmarks: Im Drum @ 36s, Drop @ 44s, Verse 1 @ 14s, Sub-verse @ 29s, Verse 2 @ 58s
  const atIntro = helpers.lookupStructureAtTime(structMap, 3.0);
  const atV1 = helpers.lookupStructureAtTime(structMap, 14.0);
  const atSub = helpers.lookupStructureAtTime(structMap, 29.0);
  const atImDrum = helpers.lookupStructureAtTime(structMap, 36.2);
  const atDrop = helpers.lookupStructureAtTime(structMap, 44.0);
  const atV2 = helpers.lookupStructureAtTime(structMap, 58.0);

  assert.equal(atIntro.section.type, 'intro', `Expected intro at 3s, got ${atIntro.section.type}`);
  assert.equal(atV1.section.type, 'verse', `Expected verse at 14s, got ${atV1.section.type}`);
  assert.ok(atSub.section.type === 'sub_verse' || atSub.section.type === 'verse', `Expected sub_verse/verse at 29s, got ${atSub.section.type}`);
  assert.equal(atImDrum.isDrumMute, true, `Expected Im Drum (drum cutout) at 36.2s, got ${atImDrum.section.type} (${atImDrum.label})`);
  assert.equal(atDrop.isDrop, true, `Expected Drop at 44s, got ${atDrop.section.type} (${atDrop.label})`);
  assert.equal(atV2.isVerse, true, `Expected Verse 2 at 58s, got ${atV2.section.type}`);
  assert.ok(atV2.verseNumber >= 2, `Expected Verse 2 numbering >= 2, got ${atV2.verseNumber}`);

  // Verify Im Drum knows Drop is right around the corner (look-ahead!)
  assert.ok(atImDrum.nextSection && atImDrum.nextSection.type === 'drop', 'Im Drum should look ahead to upcoming Drop');
  assert.ok(atImDrum.timeToNext > 0 && atImDrum.timeToNext < 4.0);

  // 2. External JSON Structure Map parser (supports both allin1 segments & custom sections)
  const allin1Json = JSON.stringify({
    segments: [
      { start: 0, end: 12, label: 'intro' },
      { start: 12, end: 36, label: 'verse' },
      { start: 36, end: 48, label: 'pre-chorus' },
      { start: 48, end: 52, label: 'drum_break' },
      { start: 52, end: 76, label: 'chorus' },
      { start: 76, end: 98, label: 'verse' },
      { start: 98, end: 112, label: 'outro' },
    ]
  });
  const extMap = helpers.parseExternalStructureJson(allin1Json);
  assert.ok(extMap && extMap.source === 'external_json');
  assert.equal(extMap.sections.length, 7);
  assert.equal(helpers.lookupStructureAtTime(extMap, 40).section.type, 'sub_verse');
  assert.equal(helpers.lookupStructureAtTime(extMap, 50).isDrumMute, true);
  assert.equal(helpers.lookupStructureAtTime(extMap, 60).isDrop, true);
  assert.equal(helpers.lookupStructureAtTime(extMap, 84).label, 'Verse 2');
  assert.equal(helpers.parseExternalStructureJson('invalid json'), null);

  // 3. Music Section Director + Verse Environment Director react cleanly to scanned Im Drum & Drop
  const dir = helpers.createMusicDirectorState();
  for (let i = 0; i < 15; i++) {
    helpers.stepMusicSectionDirector(
      dir,
      { energy: 0.25, subEnv: 0.05, bassEnv: 0.05, vocalEnv: 0.45, playing: true },
      { hasLyric: true, hasLyricsLoaded: true },
      0.08,
      { enabled: true, structureSnap: atImDrum }
    );
  }
  assert.equal(dir.section, 'im_drum', `Expected director section 'im_drum', got ${dir.section}`);
  assert.ok(dir.drumMuteMix > 0.65);

  const vSt = helpers.createVerseEnvironmentState();
  let vHush: any = null;
  for (let i = 0; i < 15; i++) {
    vHush = helpers.stepVerseEnvironmentDirector(
      vSt,
      { playing: true, section: 'im_drum', structure: atImDrum },
      0.08,
      { enabled: true, reducedMotion: false }
    );
  }
  assert.equal(vHush.sectionType, 'im_drum');
  assert.equal(vHush.sectionLabel, 'Im Drum');
  assert.ok(vHush.drumMuteMix > 0.65, `Expected verse director drumMuteMix > 0.65, got ${vHush.drumMuteMix}`);
  assert.ok(vHush.scopeBreath >= 0.25, `Expected cinema scope breath during Im Drum hush, got ${vHush.scopeBreath}`);

  const vDrop = helpers.stepVerseEnvironmentDirector(
    vSt,
    { playing: true, section: 'drop_show', structure: atDrop },
    0.08,
    { enabled: true, reducedMotion: false }
  );
  assert.equal(vDrop.changed, true);
  assert.equal(vDrop.reason, 'struct_drop');
  assert.equal(vDrop.env.id, helpers.VERSE_ENVIRONMENTS[atDrop.envIdx].id);
});

test('33. True 4-Tier Per-Layer Optical DOF (CoC math, focus pull, aspect-corrected UV radius, persistence & project.json)', () => {
  // 1. Verify physical depth assignments across all 4 depth tiers
  assert.equal(helpers.getLayerOpticalDepth('bg_room'), 0.12);
  assert.equal(helpers.getLayerOpticalDepth('window_weather'), 0.12);
  assert.equal(helpers.getLayerOpticalDepth('bg_vines'), 0.34);
  assert.equal(helpers.getLayerOpticalDepth('left_head'), 0.72);
  assert.equal(helpers.getLayerOpticalDepth('right_head'), 0.78);
  assert.equal(helpers.getLayerOpticalDepth('center_halo'), 0.98);
  assert.equal(helpers.getLayerOpticalDepth('center_head'), 1.00);
  assert.equal(helpers.getLayerOpticalDepth('fg_duvet'), 1.08);
  assert.equal(helpers.getLayerOpticalDepth('fg_headphones'), 1.15);
  assert.equal(helpers.getLayerOpticalDepth('fg_laptop'), 1.15);

  // 2. Idle wide ('auto') keeps all 3 characters crisp while bokeh'ing BG and FG props
  const st = helpers.createOpticalDofState();
  let snap = helpers.stepOpticalDofState(st, 0.05, {
    filtersMaster: true,
    fxDof: 0.85,
    mode: 'auto',
    isSoftwareGl: false,
  });
  assert.equal(snap.enabled, true);
  assert.equal(snap.activeTier, 'chars');
  assert.equal(snap.left.coc, 0);
  assert.equal(snap.right.coc, 0);
  assert.equal(snap.center.coc, 0);
  assert.ok(snap.bg.coc > 0.35, `Expected BG CoC > 0.35 in wide mode, got ${snap.bg.coc}`);
  assert.ok(snap.vines.coc > 0.20, `Expected vines CoC > 0.20 in wide mode, got ${snap.vines.coc}`);
  assert.ok(snap.fgDuvet.coc > 0.05, `Expected fgDuvet CoC > 0.05 in wide mode, got ${snap.fgDuvet.coc}`);
  assert.ok(snap.fgProp.coc > 0.20, `Expected fgProp CoC > 0.20 in wide mode, got ${snap.fgProp.coc}`);

  // 3. Hero focus ('hero') isolates Cinnamley crisp, gently softens Shiro/Rei, strongly bokehs BG & FG
  for (let i = 0; i < 40; i++) {
    snap = helpers.stepOpticalDofState(st, 0.05, { filtersMaster: true, fxDof: 1.0, mode: 'hero' });
  }
  assert.equal(snap.activeTier, 'hero');
  assert.equal(snap.center.coc, 0);
  assert.ok(snap.left.coc > 0.15, `Expected Shiro defocused in hero mode, got ${snap.left.coc}`);
  assert.ok(snap.right.coc > 0.10, `Expected Rei defocused in hero mode, got ${snap.right.coc}`);
  assert.ok(snap.bg.coc > snap.left.coc, 'Expected BG more blurred than mid-rear characters in hero mode');
  assert.ok(snap.fgProp.coc > 0.15, `Expected FG props blurred in hero mode, got ${snap.fgProp.coc}`);

  // 4. Foreground focus ('fg') makes duvet/props crisp while defocusing characters & BG
  for (let i = 0; i < 40; i++) {
    snap = helpers.stepOpticalDofState(st, 0.05, { filtersMaster: true, fxDof: 1.0, mode: 'fg' });
  }
  assert.equal(snap.activeTier, 'fg');
  assert.equal(snap.fgDuvet.coc, 0);
  assert.equal(snap.fgProp.coc, 0);
  assert.ok(snap.center.coc > 0.05, `Expected center defocused in fg mode, got ${snap.center.coc}`);
  assert.ok(snap.bg.coc > 0.70, `Expected BG heavily bokeh'd in fg mode, got ${snap.bg.coc}`);

  // 5. Background focus ('bg') makes room crisp & triggers rackPulse on big plane shift
  const bgFirst = helpers.stepOpticalDofState(st, 0.05, { filtersMaster: true, fxDof: 1.0, mode: 'bg' });
  assert.ok(bgFirst.rackPulse > 0.5, `Expected rackPulse spike when switching fg -> bg, got ${bgFirst.rackPulse}`);
  for (let i = 0; i < 40; i++) {
    snap = helpers.stepOpticalDofState(st, 0.05, { filtersMaster: true, fxDof: 1.0, mode: 'bg' });
  }
  assert.equal(snap.activeTier, 'bg');
  assert.equal(snap.bg.coc, 0);
  assert.ok(snap.fgProp.coc > 0.75, `Expected FG props strongly bokeh'd in bg mode, got ${snap.fgProp.coc}`);

  // Verify asymmetric near-field multiplier (near layers blur stronger than equidistant far layers)
  const nearDof = helpers.computeLayerOpticalDof(0.86 + 0.25, 0.86, 1.0, { tol: 0.04 });
  const farDof = helpers.computeLayerOpticalDof(0.86 - 0.25, 0.86, 1.0, { tol: 0.04 });
  assert.ok(nearDof.coc > farDof.coc, `Expected near CoC (${nearDof.coc}) > equidistant far CoC (${farDof.coc})`);

  // 6. Auto focus priority: holdChar > cinemaShot > pointerFresh hover > idle
  const tHold = helpers.resolveOpticalFocusTarget('auto', {
    holdChar: 'left',
    holdProgress: 0.6,
    cinemaShot: 'hero_center',
    pointerFresh: true,
    hoverProp: 'laptop',
  });
  assert.equal(tHold.z, 0.72);
  assert.equal(tHold.label, 'Shiro');

  const tCine = helpers.resolveOpticalFocusTarget('auto', {
    cinemaShot: 'portrait_right',
    cinemaDof: 0.7,
    pointerFresh: true,
    hoverProp: 'laptop',
  });
  assert.equal(tCine.z, 0.78);
  assert.equal(tCine.label, 'Rei');

  const tHoverProp = helpers.resolveOpticalFocusTarget('auto', {
    pointerFresh: true,
    hoverProp: 'headphones',
    hoverWindow: true,
  });
  assert.equal(tHoverProp.tier, 'fg');
  assert.equal(tHoverProp.z, 1.14);

  const tHoverWin = helpers.resolveOpticalFocusTarget('auto', {
    pointerFresh: true,
    hoverWindow: true,
  });
  assert.equal(tHoverWin.tier, 'bg');
  assert.equal(tHoverWin.z, 0.16);

  // 7. Disabling filtersMaster or fxDof=0 zeros all CoC cleanly
  const offSnap = helpers.stepOpticalDofState(st, 0.05, { filtersMaster: false, fxDof: 1.4, mode: 'fg' });
  assert.equal(offSnap.enabled, false);
  assert.equal(offSnap.bg.coc, 0);
  assert.equal(offSnap.fgProp.screenRadius, 0);

  const zeroSnap = helpers.stepOpticalDofState(st, 0.05, { filtersMaster: true, fxDof: 0, mode: 'fg' });
  assert.equal(zeroSnap.enabled, false);
  assert.equal(zeroSnap.bg.coc, 0);

  // 8. Aspect-corrected UV bokeh radius math & tiny-layer safety clamp
  const zeroRad = helpers.computeLayerDofUvRadius(0, [0, 0, 1, 1], 1.0, 16 / 9);
  assert.equal(zeroRad[0], 0);
  assert.equal(zeroRad[1], 0);
  const [ruFull, rvFull] = helpers.computeLayerDofUvRadius(0.015, [0, 0, 1, 1], 1.0, 16 / 9);
  assert.ok(Math.abs(rvFull / ruFull - 16 / 9) < 0.01, `Expected isotropic circular ratio ~16/9, got ${(rvFull / ruFull).toFixed(3)}`);
  const [ruTiny, rvTiny] = helpers.computeLayerDofUvRadius(0.018, [0.4, 0.4, 0.43, 0.43], 1.0, 16 / 9);
  assert.ok(ruTiny <= 0.11 && rvTiny <= 0.11, `Expected tiny-layer UV radius <= 0.11, got [${ruTiny}, ${rvTiny}]`);

  // 9. Settings persistence round-trip + project.json schema validation (preserving version 8)
  const ser = helpers.serializeUserSettings({ fxDof: 1.42, dofFocusMode: 'fg' }, {});
  const deser = helpers.deserializeUserSettings(ser, { fxDof: 0.85, dofFocusMode: 'auto' });
  assert.equal(deser.ok, true);
  assert.equal(deser.cfg.fxDof, 1.42);
  assert.equal(deser.cfg.dofFocusMode, 'fg');

  const serInvalid = helpers.serializeUserSettings({ fxDof: 9.9, dofFocusMode: 'bogus_plane' }, {});
  const deserInvalid = helpers.deserializeUserSettings(serInvalid, { fxDof: 0.85, dofFocusMode: 'auto' });
  assert.equal(deserInvalid.ok, true);
  assert.equal(deserInvalid.cfg.fxDof, 2.0);
  assert.equal(deserInvalid.cfg.dofFocusMode, 'auto');

  const pj = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'project.json'), 'utf8'));
  assert.equal(pj.version, 8);
  assert.ok(pj.general && pj.general.properties && pj.general.properties.fx_dof, 'Missing project.json property: fx_dof');
  assert.ok(pj.general.properties.dof_focus_mode, 'Missing project.json property: dof_focus_mode');
  assert.equal(pj.general.properties.dof_focus_mode.options.length, 5);
});

test('34. Test Track #4 (LIVE & LEARN Interlude) word-level sync, speedcore drop silence break, embedded cover & filename auto-match', () => {
  assert.equal(helpers.BUILTIN_TRACKS.length, 8, 'Expected 8 built-in tracks');
  const llTrack = helpers.BUILTIN_TRACKS.find((t: any) => t.id === 'livelearn');
  assert.ok(llTrack, 'Expected built-in livelearn track in BUILTIN_TRACKS');
  assert.equal(llTrack.index, 4);
  assert.equal(llTrack.durationSec, 189);
  assert.equal(
    llTrack.src,
    'assets/music/live-and-learn.mp3'
  );

  // Audio file exists on disk and contains embedded ID3 APIC album cover art
  const audioDiskPath = path.resolve(process.cwd(), llTrack.src.replace(/^\//, ''));
  assert.ok(fs.existsSync(audioDiskPath), `Expected audio file on disk at ${audioDiskPath}`);
  const mp3Buf = fs.readFileSync(audioDiskPath);
  const cover = helpers.extractEmbeddedAudioCover(
    new Uint8Array(mp3Buf.buffer, mp3Buf.byteOffset, Math.min(mp3Buf.byteLength, 1024 * 1024))
  );
  assert.ok(cover && cover.size > 20000 && cover.bytes && cover.bytes.byteLength > 20000, 'Expected embedded album cover in LIVE & LEARN MP3');

  // Parse YAML -> Enhanced LRC -> Lines -> Chunks
  const lrc = helpers.parseLrclibYamlLyricsfile(helpers.SAMPLE_LIVELEARN_YAML);
  assert.ok(lrc && lrc.includes('<00:18.23>I <00:18.65>was'), 'YAML must convert to inline word-synced LRC');
  assert.ok(lrc.includes('<00:20.92>naive') && lrc.includes("<00:22.37>Didn't"), 'Step-2 calibrated beat-7 and line-2 onsets must be preserved');
  assert.ok(lrc.includes('[01:10.46]'), 'Speedcore drop break must emit [01:10.46] silence marker');
  assert.ok(lrc.includes('[02:56.39]'), 'Outro break must emit [02:56.39] silence marker');

  const lines = helpers.parseEnhancedLrc(lrc);
  assert.equal(lines.length, 32, `Expected 32 vocal lines (2x16 across both choruses), got ${lines.length}`);
  assert.ok(lines.every((ln: any) => ln.syncMode === 'word'), 'Every line in Track #4 must use word-level sync');

  // Exact 145.000 BPM 8-bar phrase periodicity (13.241s) and +105.931s Chorus 1 -> Chorus 2 alignment
  for (let i = 0; i < 16; i++) {
    const deltaC1C2 = lines[i + 16].start - lines[i].start;
    assert.ok(
      Math.abs(deltaC1C2 - 105.931) <= 0.025,
      `Chorus 2 line ${i} drifted from exact +105.931s (256-beat) offset: got ${deltaC1C2.toFixed(3)}s`
    );
  }
  for (let p = 1; p < 4; p++) {
    const phraseDelta = lines[p * 4].start - lines[(p - 1) * 4].start;
    assert.ok(
      Math.abs(phraseDelta - 13.241) <= 0.02,
      `Phrase ${p} start drifted from exact 8-bar 145 BPM interval (13.241s): got ${phraseDelta.toFixed(3)}s`
    );
  }

  // Strictly monotonic word timestamps within every line and across consecutive lines
  for (let li = 0; li < lines.length; li++) {
    const l = lines[li];
    assert.ok(Array.isArray(l.words) && l.words.length >= 2);
    if (li > 0) {
      assert.ok(l.start >= lines[li - 1].end - 0.001, `Line ${li} overlaps previous line`);
    }
    for (let i = 1; i < l.words.length; i++) {
      assert.ok(
        l.words[i].start > l.words[i - 1].start,
        `Non-increasing word timestamps in "${l.text}": ${l.words[i - 1].start} -> ${l.words[i].start}`
      );
    }
  }

  // Silence breaks clear lyrics during intro (0:08), speedcore drop (1:35), and outro (3:02)
  const chunks = helpers.buildLyricChunks(lines);
  for (const silentSec of [8.0, 95.0, 182.0]) {
    const active = chunks.filter((c: any) => c.start <= silentSec && c.end >= silentSec);
    assert.equal(active.length, 0, `Expected zero active lyric chunks during instrumental at ${silentSec}s`);
  }

  // Vocals are active during Chorus 1 (0:21.2, 0:50.0) and Chorus 2 (2:07.1, 2:49.0)
  for (const vocalSec of [21.2, 50.0, 127.1, 169.0]) {
    const active = chunks.filter((c: any) => c.start <= vocalSec && c.end >= vocalSec);
    assert.ok(active.length >= 1, `Expected active vocal chunk at ${vocalSec}s`);
  }

  // Uploaded filename & SMTC title auto-matching resolves cleanly to livelearn
  const matchedFile = helpers.matchBuiltinTrackByTitle(
    'fur_trash__Miko_Kailaste_-_LIVE___LEARN__Interlude__d91c29c0.mp3'
  );
  assert.ok(matchedFile && matchedFile.id === 'livelearn', 'Uploaded LIVE & LEARN MP3 must match built-in track #4');
  const matchedSmtc = helpers.matchBuiltinTrackByTitle('fur:trash, Miko Kailaste - LIVE & LEARN (Interlude)');
  assert.ok(matchedSmtc && matchedSmtc.id === 'livelearn', 'SMTC title for LIVE & LEARN must match built-in track #4');

  // Settings persistence defaults to and round-trips activeBuiltinTrackId = 'livelearn'
  const serDefault = helpers.serializeUserSettings({}, {});
  const deserDefault = helpers.deserializeUserSettings(serDefault, {});
  assert.equal(deserDefault.ok, true);
  assert.equal(deserDefault.activeBuiltinTrackId, 'livelearn');
});

test('multi-source per-layer 2.5D rim lighting: profiles, directional physics, circadian/audio reaction, aspect step, and persistence', () => {
  // 1. Excluded layers (background, halo emitter, eyes/eyelids) must stay disabled
  for (const id of ['bg_room', 'center_halo', 'left_iris', 'center_iris', 'right_iris', 'left_blink', 'center_blink', 'right_blink']) {
    const p = helpers.getLayerRimProfile(id);
    assert.equal(p.enabled, false, `Expected ${id} to have rim lighting disabled`);
  }

  // 2. Active receiver hierarchy: Rei closest to window, Cinnamley strongest Halo, Duvet/Plush strongest Laptop bounce
  const reiEar = helpers.getLayerRimProfile('right_ear_R');
  const shiroEar = helpers.getLayerRimProfile('left_ear_L');
  const cinEar = helpers.getLayerRimProfile('center_ear_L');
  const duvet = helpers.getLayerRimProfile('fg_duvet');
  const vines = helpers.getLayerRimProfile('bg_vines');
  assert.ok(reiEar.win > shiroEar.win, 'Rei (closest to window) must receive stronger window rim than Shiro');
  assert.ok(cinEar.halo > reiEar.halo && cinEar.halo > shiroEar.halo, 'Cinnamley ears must receive strongest halo rim');
  assert.ok(duvet.lap > duvet.win && duvet.lap > 0.85, 'Foreground duvet must receive strong laptop bounce rim');
  assert.equal(vines.halo, 0, 'Background vines must not receive halo rim');

  // 3. Directional physics: upper-right window lights top-right outward normal, NOT bottom-left
  const [wx, wy] = helpers.RIM_LIGHT_DIRS.window;
  const wTopRight = helpers.computeRimDirectionalWeight(0.78, -0.62, wx, wy);
  const wBotLeft  = helpers.computeRimDirectionalWeight(-0.78, 0.62, wx, wy);
  assert.ok(wTopRight > 0.95, `Expected top-right edge to receive full window rim, got ${wTopRight}`);
  assert.equal(wBotLeft, 0, `Expected opposite bottom-left edge to receive zero window rim, got ${wBotLeft}`);

  // Laptop bottom-up light lights bottom-facing edges (+y) and NOT top edges (-y)
  const [lx, ly] = helpers.RIM_LIGHT_DIRS.laptop;
  assert.ok(helpers.computeRimDirectionalWeight(0.16, 0.98, lx, ly) > 0.95);
  assert.equal(helpers.computeRimDirectionalWeight(0.0, -1.0, lx, ly), 0);

  // 4. Master off / fxRimLight=0 cleanly zeroes all 3 light channels
  const offMaster = helpers.computeSceneRimLights({ filtersMaster: false, fxRimLight: 1.2 });
  assert.equal(offMaster.enabled, false);
  assert.equal(offMaster.strength, 0);
  const offZero = helpers.computeSceneRimLights({ filtersMaster: true, fxRimLight: 0 });
  assert.equal(offZero.enabled, false);

  // 5. Circadian warm dusk vs cool night + lightning & audio reactivity + anti-blowout clamping
  const duskRim = helpers.computeSceneRimLights({
    filtersMaster: true, fxRimLight: 1.0, glow: 1.0, nightFactor: 0.35,
    rayTint: [1.05, 0.68, 0.44], skyTint: [0.98, 0.62, 0.46],
    bass: 0.1, mid: 0.1, vocal: 0.1, high: 0.1
  });
  const nightDropRim = helpers.computeSceneRimLights({
    filtersMaster: true, fxRimLight: 1.0, glow: 1.0, nightFactor: 0.95,
    rayTint: [0.56, 0.72, 1.00], skyTint: [0.52, 0.68, 1.04],
    lightningFlash: 0.9, bass: 1.1, mid: 0.8, vocal: 0.9, high: 0.8, kick: 0.9, drop: 0.8, bgLyricDim: 0.8
  });
  assert.equal(duskRim.enabled, true);
  assert.ok(duskRim.winCol[0] > duskRim.winCol[2], 'Warm dusk window rim must have red > blue');
  assert.ok(nightDropRim.winCol[2] > nightDropRim.winCol[0], 'Night window rim must have blue > red');
  assert.ok(nightDropRim.lapAmt > duskRim.lapAmt * 1.35, 'Audio drop/bass must boost laptop rim bounce');
  assert.ok(nightDropRim.winAmt > duskRim.winAmt, 'Lightning + high sparkle must boost window rim');
  assert.ok(nightDropRim.strength <= 1.9, 'Master rim strength must remain anti-blowout clamped');

  // 6. Aspect-corrected per-layer UV step is larger in UV for small cropped layers than full-frame layers
  const earUniforms = helpers.computeLayerRimUniforms('center_ear_L', nightDropRim, [0.40, 0.18, 0.50, 0.34], 1.0, 16 / 9);
  const duvetUniforms = helpers.computeLayerRimUniforms('fg_duvet', nightDropRim, [0.0, 0.56, 1.0, 1.0], 1.0, 16 / 9);
  const irisUniforms = helpers.computeLayerRimUniforms('center_iris', nightDropRim, [0.44, 0.34, 0.56, 0.44], 1.0, 16 / 9);
  assert.equal(irisUniforms.enabled, false);
  assert.equal(earUniforms.enabled, true);
  assert.ok(earUniforms.stepUv[0] > duvetUniforms.stepUv[0], 'Smaller cropped ear texture needs larger UV step for consistent screen px width');
  assert.ok(earUniforms.stepUv[0] <= 0.018 && earUniforms.stepUv[1] <= 0.018, 'UV step must stay safely clamped');

  // 7. Persistence round-trips & clamps fxRimLight, and project.json keeps version 8 + fx_rim_light
  const ser = helpers.serializeUserSettings({ fxRimLight: 1.45 }, {});
  const deser = helpers.deserializeUserSettings(ser, {});
  assert.equal(deser.ok, true);
  assert.equal(deser.cfg.fxRimLight, 1.45);
  const clamped = helpers.deserializeUserSettings(helpers.serializeUserSettings({ fxRimLight: 9.9 }, {}), {});
  assert.equal(clamped.cfg.fxRimLight, 2);

  const pj = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'project.json'), 'utf8'));
  assert.equal(pj.version, 8, 'project.json must preserve version 8');
  assert.ok(pj.general.properties.fx_rim_light, 'project.json must define fx_rim_light property');
  assert.equal(pj.general.properties.fx_rim_light.type, 'slider');
});

test('depth-interleaved 3D atmosphere & window cloud-shadow gobo: 3 tiers, face-safe weights, rain caustics, breeze physics & persistence', () => {
  // 1. 3 depth tiers are strictly ordered from back (behind chars) -> mid (between Shiro/Rei & Cin) -> front (foreground bokeh)
  assert.equal(helpers.ATMOS_DEPTH_TIERS.length, 3);
  const [backT, midT, frontT] = helpers.ATMOS_DEPTH_TIERS;
  assert.ok(backT.zPlane < midT.zPlane && midT.zPlane < frontT.zPlane, 'Depth tiers must strictly increase in Z');
  assert.ok(backT.opticalZ < midT.opticalZ && midT.opticalZ < frontT.opticalZ, 'Optical DOF depths must strictly increase');

  // 2. Irises/halo/bg_room stay gobo-free; eyelids match their parent head gobo identically; clothes/duvet/ears receive rich cloud-shadow gobo
  for (const id of ['bg_room', 'center_halo', 'left_iris', 'center_iris', 'right_iris']) {
    assert.equal(helpers.getLayerGoboWeight(id), 0, `Expected ${id} to have zero gobo weight`);
  }
  assert.equal(helpers.getLayerGoboWeight('left_blink'), helpers.getLayerGoboWeight('left_head'));
  assert.equal(helpers.getLayerGoboWeight('center_blink'), helpers.getLayerGoboWeight('center_head'));
  assert.equal(helpers.getLayerGoboWeight('right_blink'), helpers.getLayerGoboWeight('right_head'));
  assert.ok(helpers.getLayerGoboWeight('center_head') > 0.3 && helpers.getLayerGoboWeight('center_head') <= 0.55);
  assert.ok(helpers.getLayerGoboWeight('fg_duvet') >= 0.95);
  assert.ok(helpers.getLayerGoboWeight('right_ear_R') >= 1.0);

  // 3. Screen-space Window Gobo math: closer to upper-right window has higher winProx; cloudDip safely clamped <= 0.24
  const nearWin = helpers.evaluateWindowGoboAt(0.88, 0.14, 1.5, 0.85, 0.18, 2.0);
  const farCorner = helpers.evaluateWindowGoboAt(0.08, 0.92, 1.5, 0.85, 0.18, 2.0);
  assert.ok(nearWin.winProx > farCorner.winProx + 0.5, 'Upper-right window must have stronger proximity than bottom-left corner');
  assert.ok(nearWin.cloudDip >= 0 && nearWin.cloudDip <= 0.24, 'Cloud shadow dip must stay clamped <= 0.24');
  assert.ok(farCorner.cloudDip >= 0 && farCorner.cloudDip <= 0.24);
  const clearNoCaustic = helpers.evaluateWindowGoboAt(0.85, 0.20, 1.5, 0.0, 0.14, 2.0);
  assert.equal(clearNoCaustic.caustic, 0, 'Zero causticAmt must produce zero caustic glare');

  // 4. Deterministic 3-tier particle simulation & weather coupling
  const st = helpers.createDepthAtmosState(42);
  assert.equal(st.particles.length, backT.count + midT.count + frontT.count);
  const p0x = st.particles[0].x;
  const rainSnap = helpers.stepDepthAtmosState(st, 0.05, {
    filtersMaster: true, fxDepthAtmos: 1.0, particles: true,
    weatherMode: 'rain', weatherIntensity: 1.0, nightFactor: 0.9,
    rayTint: [0.58, 0.76, 1.0], skyTint: [0.50, 0.68, 1.0],
    breezeX: 0.4, bass: 0.3, vocal: 0.2, high: 0.4
  });
  assert.equal(rainSnap.enabled, true);
  assert.ok(rainSnap.gobo.enabled && rainSnap.gobo.causticAmt > 0.7, 'Rain weather must activate glass water caustics');
  assert.ok(rainSnap.totalActive > 20, 'Active 3-tier particles must populate all 3 planes');
  assert.notEqual(st.particles[0].x, p0x, 'Stepping must advance particle coordinates');

  // Soft-GL & particles-off behavior
  const noPartSnap = helpers.stepDepthAtmosState(st, 0.05, {
    filtersMaster: true, fxDepthAtmos: 1.0, particles: false, weatherMode: 'sakura'
  });
  assert.equal(noPartSnap.totalActive, 0, 'particles=false must zero particle draws while preserving gobo lighting');
  assert.equal(noPartSnap.gobo.enabled, true);

  const offSnap = helpers.stepDepthAtmosState(st, 0.05, { filtersMaster: false, fxDepthAtmos: 1.2 });
  assert.equal(offSnap.enabled, false);
  assert.equal(offSnap.gobo.enabled, false);

  // Per-layer gobo uniforms
  const duvetGobo = helpers.computeLayerGoboUniforms('fg_duvet', rainSnap);
  const irisGobo = helpers.computeLayerGoboUniforms('center_iris', rainSnap);
  assert.equal(duvetGobo.enabled, true);
  assert.ok(duvetGobo.amt > 0.5);
  assert.equal(irisGobo.enabled, false);

  // 5. Persistence round-trips & clamps fxDepthAtmos, and project.json keeps version 8 + fx_depth_atmos
  const ser = helpers.serializeUserSettings({ fxDepthAtmos: 1.35 }, {});
  const deser = helpers.deserializeUserSettings(ser, {});
  assert.equal(deser.ok, true);
  assert.equal(deser.cfg.fxDepthAtmos, 1.35);
  const clamped = helpers.deserializeUserSettings(helpers.serializeUserSettings({ fxDepthAtmos: 7.5 }, {}), {});
  assert.equal(clamped.cfg.fxDepthAtmos, 2);

  const pj = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'project.json'), 'utf8'));
  assert.equal(pj.version, 8, 'project.json must preserve version 8');
  assert.ok(pj.general.properties.fx_depth_atmos, 'project.json must define fx_depth_atmos property');
  assert.equal(pj.general.properties.fx_depth_atmos.type, 'slider');
});













test('GOOD RIDDANCE matches local audio, preserves word times and both instrumental breaks',()=>{
  const track=helpers.matchBuiltinTrackByTitle('fur：trash, Miko Kailaste - GOOD RIDDANCE.mp3');
  assert.equal(track.index,5);
  assert.ok(fs.statSync(track.src).size>1000000);
  assert.equal(track.lyrics,fs.readFileSync('assets/cin/good-riddance.lrc','utf8'));
  const lines=helpers.parseEnhancedLrc(track.lyrics);
  const words=lines.flatMap((line:any)=>line.words);
  assert.ok(words.length>150);
  for (const [i,w] of words.entries()){
    assert.ok(w.start>=0 && w.start<w.end && w.end<=track.durationSec);
    if(i) assert.ok(w.start>words[i-1].start);
  }
  for(const gap of [70,170,228]) assert.ok(!lines.some((ln:any)=>ln.start<=gap && ln.end>gap));
  // Step-2 calibrated 80.000 BPM grid: Chorus 2 starts at exact 02:12.36 (+96.00s from Chorus 1 at 00:36.36)
  const lineText = (ln:any) => (ln.text || (ln.words || []).map((w:any)=>w.text).join(' '));
  const c1 = lines.find((ln:any)=>lineText(ln).startsWith('Good riddance'));
  const c2 = lines.find((ln:any)=>Math.abs(ln.start-132.36)<.01 && lineText(ln).startsWith('Good riddance'));
  assert.ok(c1 && c2, 'Expected both Chorus 1 (00:36.36) and Chorus 2 (02:12.36) Good riddance lines');
  assert.ok(Math.abs((c2.start - c1.start) - 96.0) < 0.01, `Expected exact +96.00s Chorus 1->2 offset, got ${c2.start - c1.start}`);
  // Post-drop 1 (01:24.60) -> Post-drop 2 (03:00.60) also locks to exact +96.00s
  const pd1 = lines.find((ln:any)=>lineText(ln).startsWith('I can see without'));
  const pd2 = lines.find((ln:any)=>ln.start > 150 && lineText(ln).startsWith('I can see without'));
  assert.ok(pd1 && pd2 && Math.abs((pd2.start - pd1.start) - 96.0) < 0.01, 'Expected exact +96.00s Post-drop 1->2 offset');
  // Verse 1 lines lock cleanly to 6.00s (2-bar 80 BPM) grid
  const v1Starts = lines.slice(4, 8).map((ln:any)=>ln.start);
  for (let i = 1; i < v1Starts.length; i++) {
    assert.ok(Math.abs((v1Starts[i] - v1Starts[i - 1]) - 6.0) < 0.02, `Verse 1 line ${i} drifted from 6.00s grid`);
  }
});

test('Track #6 (HEAVEN SAYS MANDELA MIX) LRCLIB sync, instrumental drop breaks, embedded cover & filename auto-match', () => {
  assert.equal(helpers.BUILTIN_TRACKS.length, 8, 'Expected 8 built-in tracks');
  const hsTrack = helpers.BUILTIN_TRACKS.find((t: any) => t.id === 'heavensays');
  assert.ok(hsTrack, 'Expected built-in heavensays track in BUILTIN_TRACKS');
  assert.equal(hsTrack.index, 6);
  assert.ok(Math.abs(hsTrack.durationSec - 257.045) < 0.5);
  assert.equal(
    hsTrack.src,
    'assets/music/heaven-says.mp3'
  );

  // Audio file exists on disk and contains embedded ID3 APIC album cover art
  const audioDiskPath = path.resolve(process.cwd(), hsTrack.src.replace(/^\//, ''));
  assert.ok(fs.existsSync(audioDiskPath), `Expected audio file on disk at ${audioDiskPath}`);
  const mp3Buf = fs.readFileSync(audioDiskPath);
  const cover = helpers.extractEmbeddedAudioCover(
    new Uint8Array(mp3Buf.buffer, mp3Buf.byteOffset, Math.min(mp3Buf.byteLength, 1024 * 1024))
  );
  assert.ok(cover && cover.size > 20000 && cover.bytes && cover.bytes.byteLength > 20000, 'Expected embedded album cover in HEAVEN SAYS MP3');

  // Parse LRCLIB LRC -> Lines -> Chunks
  const lines = helpers.parseEnhancedLrc(hsTrack.lyrics);
  assert.equal(lines.length, 95, `Expected 95 LRCLIB vocal lines for HEAVEN SAYS (MANDELA MIX), got ${lines.length}`);

  // Strictly monotonic line & word timestamps within track duration
  for (let li = 0; li < lines.length; li++) {
    const l = lines[li];
    assert.ok(l.start >= 0 && l.start < l.end && l.end <= hsTrack.durationSec, `Out-of-bounds line ${li}`);
    if (li > 0) {
      assert.ok(l.start >= lines[li - 1].end - 0.001, `Line ${li} overlaps previous line`);
    }
    assert.ok(Array.isArray(l.words) && l.words.length >= 1);
    for (let i = 1; i < l.words.length; i++) {
      assert.ok(l.words[i].start > l.words[i - 1].start, `Non-increasing word timestamp in line ${li}`);
    }
  }

  // Silence breaks clear lyrics during intro speech (0:05), metal drop (0:40), and ending drone (4:08)
  const chunks = helpers.buildLyricChunks(lines);
  for (const silentSec of [5.0, 40.0, 248.0]) {
    const active = chunks.filter((c: any) => c.start <= silentSec && c.end >= silentSec);
    assert.equal(active.length, 0, `Expected zero active lyric chunks during instrumental at ${silentSec}s`);
  }

  // Vocals are active across intro, Chorus 1, Spelling 1, Rap verse, Final Chorus & Outro
  for (const vocalSec of [12.0, 48.5, 62.0, 123.0, 171.0, 235.0]) {
    const active = chunks.filter((c: any) => c.start <= vocalSec && c.end >= vocalSec);
    assert.ok(active.length >= 1, `Expected active vocal chunk at ${vocalSec}s`);
  }

  // Filename & SMTC auto-matching resolves cleanly to heavensays
  const matchedFile = helpers.matchBuiltinTrackByTitle(
    'Z_Sharp_Studios_-_HEAVEN_SAYS__MANDELA_MIX__30c168a8.mp3'
  );
  assert.ok(matchedFile && matchedFile.id === 'heavensays', 'Uploaded HEAVEN SAYS MP3 must match built-in track #6');
  const matchedSmtc = helpers.matchBuiltinTrackByTitle('Z Sharp Studios - HEAVEN SAYS (MANDELA MIX)');
  assert.ok(matchedSmtc && matchedSmtc.id === 'heavensays', 'SMTC title for HEAVEN SAYS must match built-in track #6');
});

test('Track #7 (MARETU - マジカルドクター) LRCLIB sync, speedcore drop breaks, embedded cover & JP/EN title auto-match', () => {
  assert.equal(helpers.BUILTIN_TRACKS.length, 8, 'Expected 8 built-in tracks');
  const mdTrack = helpers.BUILTIN_TRACKS.find((t: any) => t.id === 'magicaldoctor');
  assert.ok(mdTrack, 'Expected built-in magicaldoctor track in BUILTIN_TRACKS');
  assert.equal(mdTrack.index, 7);
  assert.ok(Math.abs(mdTrack.durationSec - 220.238) < 0.5);
  assert.equal(
    mdTrack.src,
    'assets/music/magical-doctor.mp3'
  );

  // Audio file exists on disk and contains embedded ID3 APIC album cover art
  const audioDiskPath = path.resolve(process.cwd(), mdTrack.src.replace(/^\//, ''));
  assert.ok(fs.existsSync(audioDiskPath), `Expected audio file on disk at ${audioDiskPath}`);
  const mp3Buf = fs.readFileSync(audioDiskPath);
  const cover = helpers.extractEmbeddedAudioCover(
    new Uint8Array(mp3Buf.buffer, mp3Buf.byteOffset, Math.min(mp3Buf.byteLength, 1024 * 1024))
  );
  assert.ok(cover && cover.size > 20000 && cover.bytes && cover.bytes.byteLength > 20000, 'Expected embedded album cover in マジカルドクター MP3');

  // Parse LRCLIB LRC -> Lines -> Chunks
  const lines = helpers.parseEnhancedLrc(mdTrack.lyrics);
  assert.equal(lines.length, 51, `Expected 51 LRCLIB vocal lines for マジカルドクター, got ${lines.length}`);

  // Strictly monotonic line & word timestamps within track duration
  for (let li = 0; li < lines.length; li++) {
    const l = lines[li];
    assert.ok(l.start >= 0 && l.start < l.end && l.end <= mdTrack.durationSec, `Out-of-bounds line ${li}`);
    if (li > 0) {
      assert.ok(l.start >= lines[li - 1].end - 0.001, `Line ${li} overlaps previous line`);
    }
    assert.ok(Array.isArray(l.words) && l.words.length >= 1);
    for (let i = 1; i < l.words.length; i++) {
      assert.ok(l.words[i].start > l.words[i - 1].start, `Non-increasing word timestamp in line ${li}`);
    }
  }

  // Silence breaks clear lyrics during drop 1 (0:40), drop 2 (2:08), bass solo (2:50) & outro silence (3:39)
  const chunks = helpers.buildLyricChunks(lines);
  for (const silentSec of [40.0, 128.0, 170.0, 219.0]) {
    const active = chunks.filter((c: any) => c.start <= silentSec && c.end >= silentSec);
    assert.equal(active.length, 0, `Expected zero active lyric chunks during instrumental at ${silentSec}s`);
  }

  // Vocals are active across intro, Chorus 1, Bridge, Chorus 2 & Finale
  for (const vocalSec of [2.2, 64.0, 102.0, 144.0, 182.5, 212.0]) {
    const active = chunks.filter((c: any) => c.start <= vocalSec && c.end >= vocalSec);
    assert.ok(active.length >= 1, `Expected active vocal chunk at ${vocalSec}s`);
  }

  // Japanese & English title auto-matching resolves cleanly to magicaldoctor
  const matchedJp = helpers.matchBuiltinTrackByTitle('MARETU - マジカルドクター');
  assert.ok(matchedJp && matchedJp.id === 'magicaldoctor', 'JP title for マジカルドクター must match built-in track #7');
  const matchedEn = helpers.matchBuiltinTrackByTitle('MARETU - Magical Doctor.mp3');
  assert.ok(matchedEn && matchedEn.id === 'magicaldoctor', 'EN alias Magical Doctor must match built-in track #7');
});

test('Track #8 (APOCALIPSIS, mentalHAZRD - You Are an Idiot!) word-sync, rave drop breaks, embedded cover & title auto-match', () => {
  assert.equal(helpers.BUILTIN_TRACKS.length, 8, 'Expected 8 built-in tracks');
  const track = helpers.BUILTIN_TRACKS.find((t: any) => t.id === 'idiot');
  assert.ok(track, 'Expected built-in idiot track in BUILTIN_TRACKS');
  assert.equal(track.index, 8);
  assert.ok(Math.abs(track.durationSec - 125.884) < 0.5);
  assert.equal(track.src, 'assets/music/you-are-an-idiot.mp3');

  // Audio file exists on disk and contains embedded ID3 APIC JPEG album cover art
  const audioDiskPath = path.resolve(process.cwd(), track.src.replace(/^\//, ''));
  assert.ok(fs.existsSync(audioDiskPath), `Expected audio file on disk at ${audioDiskPath}`);
  const mp3Buf = fs.readFileSync(audioDiskPath);
  const cover = helpers.extractEmbeddedAudioCover(
    new Uint8Array(mp3Buf.buffer, mp3Buf.byteOffset, Math.min(mp3Buf.byteLength, 1024 * 1024))
  );
  assert.ok(cover && cover.size > 20000 && cover.bytes && cover.bytes.byteLength > 20000, 'Expected embedded album cover in You Are an Idiot! MP3');

  // Parse word-synced LRC -> Lines -> Chunks
  const lines = helpers.parseEnhancedLrc(track.lyrics);
  assert.ok(lines.length >= 20, `Expected >=20 vocal lines for You Are an Idiot!, got ${lines.length}`);
  for (let li = 0; li < lines.length; li++) {
    const l = lines[li];
    assert.ok(l.start >= 0 && l.start < l.end && l.end <= track.durationSec, `Out-of-bounds line ${li}`);
    if (li > 0) {
      assert.ok(l.start >= lines[li - 1].end - 0.001, `Line ${li} overlaps previous line`);
    }
    assert.ok(Array.isArray(l.words) && l.words.length >= 1);
    for (let i = 1; i < l.words.length; i++) {
      assert.ok(l.words[i].start > l.words[i - 1].start, `Non-increasing word timestamp in line ${li}`);
    }
  }

  // Instrumental build & rave drops stay clear of stale lyrics
  const chunks = helpers.buildLyricChunks(lines);
  for (const silentSec of [12.0, 58.0, 108.0, 125.4]) {
    const active = chunks.filter((c: any) => c.start <= silentSec && c.end >= silentSec);
    assert.equal(active.length, 0, `Expected zero active lyric chunks during instrumental at ${silentSec}s`);
  }

  // Vocals are active across JP intro, chant loop, rave laugh hook, Tennis chop & finale
  for (const vocalSec of [0.8, 25.5, 46.8, 70.2, 79.6, 120.5]) {
    const active = chunks.filter((c: any) => c.start <= vocalSec && c.end >= vocalSec);
    assert.ok(active.length >= 1, `Expected active vocal chunk at ${vocalSec}s`);
  }

  // Filename & SMTC auto-matching resolves cleanly to idiot
  const matchedFile = helpers.matchBuiltinTrackByTitle('APOCALIPSIS__mentalHAZRD_-_You_Are_an_Idiot__50ae1582.mp3');
  assert.ok(matchedFile && matchedFile.id === 'idiot', 'Uploaded filename must match built-in track #8');
  const matchedSmtc = helpers.matchBuiltinTrackByTitle('APOCALIPSIS, mentalHAZRD - You Are an Idiot!');
  assert.ok(matchedSmtc && matchedSmtc.id === 'idiot', 'SMTC title must match built-in track #8');
});

test('resolveSoloLyricPlacement keeps all 3 solo characters lyrics in unobstructed scenic space without affecting Main Room', () => {
  // Main Room returns null (uses default room choreography untouched)
  assert.equal(helpers.resolveSoloLyricPlacement(null, {}, 0, true, false, 0), null);
  assert.equal(helpers.resolveSoloLyricPlacement(undefined, {}, 2, false, false, 1), null);

  for (const ch of ['left', 'center', 'right']) {
    const bg = helpers.resolveSoloLyricPlacement(ch, {}, 0, true, false, 0);
    assert.ok(bg && bg.mode === 'bg');
    assert.ok(bg.cx <= 0.36, `${ch} Slot-0 giant lyric must stay in open left window, got cx=${bg.cx}`);
    assert.ok(bg.maxW <= 0.40, `${ch} Slot-0 width must fit left negative space, got maxW=${bg.maxW}`);

    const behind = helpers.resolveSoloLyricPlacement(ch, {}, 1, false, false, 0);
    assert.ok(behind && behind.mode === 'behind');
    assert.ok(behind.x <= 0.36, `${ch} Slot-1 behind-character lyric must stay left of portrait, got x=${behind.x}`);

    for (let idx = 0; idx < 3; idx++) {
      const front = helpers.resolveSoloLyricPlacement(ch, {}, 2, false, false, idx);
      assert.ok(front && front.mode === 'front');
      assert.ok(front.x <= 0.36, `${ch} front kinetic lyric #${idx} must stay clear of portrait face, got x=${front.x}`);
      assert.ok(front.y >= 0.18 && front.y <= 0.80, `${ch} front kinetic lyric #${idx} must stay clear of top/bottom HUD, got y=${front.y}`);
    }

    const wh = helpers.resolveSoloLyricPlacement(ch, {}, 2, false, true, 0);
    assert.ok(wh && wh.mode === 'whisper' && wh.x <= 0.32);
  }

  // Rei Slot-0 stays strictly above Rei... decorative signature (y = 0.51..0.70)
  const reiBg = helpers.resolveSoloLyricPlacement('right', {}, 0, true, false, 0);
  assert.ok(reiBg.cy < 0.34, `Rei Slot-0 should stay in upper-left moonlit sky above signature, got cy=${reiBg.cy}`);

  // Cin Slot-0 stays to the right of Cin decorative signature (x = 0.014..0.25) and left of Cin portrait (x >= 0.43)
  const cinBg = helpers.resolveSoloLyricPlacement('center', {}, 0, true, false, 0);
  assert.ok(cinBg.cx >= 0.31 && cinBg.cx <= 0.37, `Cin Slot-0 should sit in moonlit gap between signature and ear, got cx=${cinBg.cx}`);
});

test('cinematic camera zoom-out has zero 1-frame teleport jump across all zoomed shots and hold release', () => {
  // 1. softClampSymmetric & softFloorZero are strictly bounded and C1 smooth
  assert.equal(helpers.softClampSymmetric(0, 0.2), 0);
  assert.ok(Math.abs(helpers.softClampSymmetric(5.0, 0.2)) < 0.2);
  assert.ok(helpers.softClampSymmetric(-5.0, 0.2) > -0.2);
  assert.equal(helpers.softFloorZero(-0.05), 0);
  assert.equal(helpers.softFloorZero(0), 0);
  assert.ok(helpers.softFloorZero(0.08) > 0.07 && helpers.softFloorZero(0.08) < 0.08);

  // 2. Settling into any zoomed shot (portrait_left, portrait_right, hero_center, dutch_drift)
  //    then cutting back to 'wide' MUST NOT teleport offX/offY/zoom on frame 1 or any subsequent frame!
  const dt = 1 / 60;
  for (const shot of ['portrait_left', 'portrait_right', 'hero_center', 'dutch_drift']) {
    const cine = helpers.createCinemaDirectorState();
    let t = 0;
    let prev = helpers.stepCinemaDirector(
      cine,
      null,
      null,
      { playing: true, energy: 0.7 },
      dt,
      { enabled: true, shotMode: shot, scopeEnabled: true, holdProgress: 0, baseScale: 1.145, reducedMotion: false, timeSec: t }
    );
    for (let i = 0; i < 150; i++) {
      t += dt;
      prev = helpers.stepCinemaDirector(
        cine,
        null,
        null,
        { playing: true, energy: 0.7 },
        dt,
        { enabled: true, shotMode: shot, scopeEnabled: true, holdProgress: 0, baseScale: 1.145, reducedMotion: false, timeSec: t }
      );
    }
    assert.ok(prev.zoom > 0.05, `Expected ${shot} to be zoomed in before pull-out, got zoom=${prev.zoom}`);

    // Now zoom out back to 'wide' and measure worst single-frame jump across 120 frames (2 full seconds)
    let maxDx = 0;
    let maxDy = 0;
    let maxDz = 0;
    for (let i = 0; i < 120; i++) {
      t += dt;
      const cur = helpers.stepCinemaDirector(
        cine,
        null,
        null,
        { playing: true, energy: 0.5 },
        dt,
        { enabled: true, shotMode: 'wide', scopeEnabled: true, holdProgress: 0, baseScale: 1.145, reducedMotion: false, timeSec: t }
      );
      maxDx = Math.max(maxDx, Math.abs(cur.offX - prev.offX));
      maxDy = Math.max(maxDy, Math.abs(cur.offY - prev.offY));
      maxDz = Math.max(maxDz, Math.abs(cur.zoom - prev.zoom));
      prev = cur;
    }
    assert.ok(maxDx < 0.015, `${shot} -> wide caused horizontal snap/jump: maxDx=${maxDx.toFixed(4)}`);
    assert.ok(maxDy < 0.015, `${shot} -> wide caused vertical snap/jump: maxDy=${maxDy.toFixed(4)}`);
    assert.ok(maxDz < 0.010, `${shot} -> wide caused zoom jump: maxDz=${maxDz.toFixed(4)}`);
    assert.ok(prev.zoom < 0.025, `Expected ${shot} -> wide to settle cleanly near wide zoom, got ${prev.zoom}`);
  }

  // 3. computeHoldCameraOffset release curve from progress=1 -> 0 has smooth, jump-free steps
  const focusLeft = { u: 0.24, v: 0.44, zoom: 0.22, roll: 0.014 };
  let prevHold = helpers.computeHoldCameraOffset(focusLeft, 1.0, 1.145);
  let maxHoldDx = 0;
  let maxHoldDz = 0;
  for (let step = 59; step >= 0; step--) {
    const p = step / 60;
    const cur = helpers.computeHoldCameraOffset(focusLeft, p, 1.145);
    maxHoldDx = Math.max(maxHoldDx, Math.abs(cur.offX - prevHold.offX));
    maxHoldDz = Math.max(maxHoldDz, Math.abs(cur.zoom - prevHold.zoom));
    prevHold = cur;
  }
  assert.ok(maxHoldDx < 0.015, `Hold release caused horizontal jump: maxHoldDx=${maxHoldDx.toFixed(4)}`);
  assert.ok(maxHoldDz < 0.010, `Hold release caused zoom jump: maxHoldDz=${maxHoldDz.toFixed(4)}`);
});

test('upgraded 7-look film filters (Velvet, Cyber, Golden) and Black Pro-Mist diffusion persist and resolve cleanly', () => {
  for (const id of ['anime', 'kodak', 'fuji', 'noir', 'velvet', 'cyber', 'golden']) {
    const p = helpers.getCinemaLookProfile(id);
    assert.equal(p.id, id);
    assert.equal(p.shadowTint.length, 3);
    assert.equal(p.hiTint.length, 3);
    assert.equal(p.flareTint.length, 3);
    assert.ok(typeof p.mistBoost === 'number' && p.mistBoost > 0, `Expected mistBoost > 0 for ${id}`);
    assert.ok(typeof p.vibrance === 'number', `Expected vibrance for ${id}`);
  }

  const velvetParams = helpers.computeCinematicPipelineParams(0.95, {
    filtersMaster: true,
    nightFactor: 0.8,
    cinemaLook: 'velvet'
  });
  assert.equal(velvetParams.lookId, 'velvet');
  assert.ok(velvetParams.mistBoost > 0.2, `Expected Velvet Mist strong mistBoost, got ${velvetParams.mistBoost}`);
  assert.ok(velvetParams.vibrance > 0.05);

  const cyberParams = helpers.computeCinematicPipelineParams(1.1, {
    filtersMaster: true,
    nightFactor: 0.9,
    cinemaLook: 'cyber'
  });
  assert.equal(cyberParams.lookId, 'cyber');
  assert.ok(cyberParams.vibrance > velvetParams.vibrance, 'Cyber look should have higher vibrance than pastel Velvet');

  const ser = helpers.serializeUserSettings({ cinemaLook: 'velvet', fxMist: 0.68 }, {});
  const deser = helpers.deserializeUserSettings(ser, { cinemaLook: 'anime', fxMist: 0.42 });
  assert.equal(deser.ok, true);
  assert.equal(deser.cfg.cinemaLook, 'velvet');
  assert.equal(deser.cfg.fxMist, 0.68);

  const pj = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'project.json'), 'utf8'));
  assert.ok(pj.general.properties.fx_mist, 'Missing project.json property fx_mist');
  assert.equal(pj.general.properties.cinema_look.options.length, 7);
});


