import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const htmlPath = path.resolve(process.cwd(), 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

function extractSlice(startMarker: string, endMarker: string): string {
  const s = html.indexOf(startMarker);
  assert.ok(s >= 0, `Could not find start marker: ${startMarker}`);
  const e = html.indexOf(endMarker, s);
  assert.ok(e > s, `Could not find end marker: ${endMarker}`);
  return html.slice(s, e);
}

const dofBlock = extractSlice(
  'const DOF_FOCUS_MODES = [',
  'function computeLayerDofUvRadius('
);
const rimAndGoboBlock = extractSlice(
  'const RIM_LIGHT_DIRS = {',
  'function createDepthAtmosState('
);
const eyeRigBlock = extractSlice(
  'const EYE_RIG = {',
  'function deformIrisBlinkAndGaze('
);
const clampAndGroupBlock = extractSlice(
  'function clampLayerTransformForEdges(box, offX, offY, scale, camRoll)',
  'function hitTestCharacter(u, v)'
);

const soloTransBlock = extractSlice(
  'const SOLO_TRANSITION_META = {',
  'const soloState = {'
);

const sandbox: Record<string, any> = {
  ASPECT: 16 / 9,
  Math
};

vm.runInNewContext(`${dofBlock}\n${rimAndGoboBlock}\n${eyeRigBlock}\n${clampAndGroupBlock}\n${soloTransBlock}\nthis.RIM_LIGHT_DIRS = RIM_LIGHT_DIRS;\nthis.SOLO_EYE_RIG = SOLO_EYE_RIG;\nthis.SOLO_TRANSITION_META = SOLO_TRANSITION_META;\nthis.SOLO_PORTRAIT_ANCHORS = SOLO_PORTRAIT_ANCHORS;`, sandbox);

const {
  getLayerOpticalDepth,
  resolveOpticalFocusTarget,
  computeLayerOpticalDof,
  computeSoloCharacterPlane,
  getLayerGroup,
  RIM_LIGHT_DIRS,
  getLayerRimProfile,
  getLayerGoboWeight,
  SOLO_EYE_RIG,
  computeBlinkMaskFactor,
  deformEyeSocketNarrowing,
  SOLO_TRANSITION_META,
  SOLO_PORTRAIT_ANCHORS,
  createSoloTransitionState,
  startSoloTransition,
  stepSoloTransition,
  createSoloMicroLifeState,
  stepSoloPortraitMicroLife
} = sandbox;

test('getLayerGroup maps all solo character anatomy layers to character groups and env/props to null', () => {
  // Shiro (left)
  for (const id of [
    'solo_shiro_body', 'solo_shiro_ear_left', 'solo_shiro_ear_right',
    'solo_shiro_head', 'solo_shiro_blink', 'solo_shiro_bangs', 'solo_shiro_plush'
  ]) {
    assert.equal(getLayerGroup(id), 'left', `${id} should belong to 'left'`);
  }
  for (const id of [
    'solo_shiro_bg', 'solo_shiro_window_cat', 'solo_shiro_fg_leaves', 'solo_shiro_lantern'
  ]) {
    assert.equal(getLayerGroup(id), null, `${id} should be an environment/prop layer (null)`);
  }

  // Cin (center)
  for (const id of [
    'solo_cin_wings_hair', 'solo_cin_halo', 'solo_cin_body', 'solo_cin_head',
    'solo_cin_x_glitch', 'solo_cin_blink', 'solo_cin_bangs', 'solo_cin_plush'
  ]) {
    assert.equal(getLayerGroup(id), 'center', `${id} should belong to 'center'`);
  }
  for (const id of ['solo_cin_bg', 'solo_cin_signature']) {
    assert.equal(getLayerGroup(id), null, `${id} should be a background layer (null)`);
  }

  // Rei (right)
  for (const id of [
    'solo_rei_backhair', 'solo_rei_body', 'solo_rei_head', 'solo_rei_blink', 'solo_rei_bangs'
  ]) {
    assert.equal(getLayerGroup(id), 'right', `${id} should belong to 'right'`);
  }
  for (const id of [
    'solo_rei_bg', 'solo_rei_signature', 'solo_rei_chime', 'solo_rei_fg_blossoms'
  ]) {
    assert.equal(getLayerGroup(id), null, `${id} should be an environment/prop layer (null)`);
  }
});

test('Solo optical DOF depths keep entire solo character sharp (idle & petting) while bokeh-blurring BG and FG blossoms', () => {
  assert.equal(getLayerOpticalDepth('solo_shiro_bg'), 0.15);
  assert.equal(getLayerOpticalDepth('solo_shiro_window_cat'), 0.15);
  assert.equal(getLayerOpticalDepth('solo_cin_signature'), 0.15);
  assert.equal(getLayerOpticalDepth('solo_shiro_lantern'), 0.38);
  assert.equal(getLayerOpticalDepth('solo_rei_chime'), 0.38);
  assert.equal(getLayerOpticalDepth('solo_cin_wings_hair'), 0.82);
  assert.equal(getLayerOpticalDepth('solo_rei_backhair'), 0.82);
  assert.equal(getLayerOpticalDepth('solo_shiro_head'), 0.86);
  assert.equal(getLayerOpticalDepth('solo_cin_plush'), 0.90);
  assert.equal(getLayerOpticalDepth('solo_rei_fg_blossoms'), 1.12);

  for (const soloChar of ['left', 'center', 'right']) {
    for (const holdProgress of [0, 1.0]) {
      const target = resolveOpticalFocusTarget('auto', {
        soloChar,
        holdChar: holdProgress > 0 ? soloChar : null,
        holdProgress,
        cinemaShot: 'portrait_left',
        cinemaDof: 1.0
      });
      assert.equal(target.z, 0.86);
      for (const id of ['solo_cin_wings_hair', 'solo_shiro_head', 'solo_shiro_plush', 'solo_rei_backhair']) {
        const res = computeLayerOpticalDof(getLayerOpticalDepth(id), target.z, 1.2, { tol: target.tol });
        assert.equal(res.coc, 0, `${id} should stay razor-sharp in solo ${soloChar} (hold=${holdProgress})`);
      }
      const bgRes = computeLayerOpticalDof(getLayerOpticalDepth('solo_rei_bg'), target.z, 1.2, { tol: target.tol });
      const fgRes = computeLayerOpticalDof(getLayerOpticalDepth('solo_rei_fg_blossoms'), target.z, 1.2, { tol: target.tol });
      assert.ok(bgRes.coc > 0.25, 'Solo BG should receive optical DOF bokeh');
      assert.ok(fgRes.coc > 0.15, 'Solo FG blossoms should receive foreground optical bokeh');
    }
  }
});

test('computeSoloCharacterPlane prevents cropped edges from entering viewport under extreme parallax & roll', () => {
  const ASPECT = 16 / 9;
  const cases = [
    { name: 'Cin',   box: [0.0, 0.0, 1.0, 1.0],         edges: { L: true,  R: true,  T: true, B: true } },
    { name: 'Shiro', box: [0.06375, 0.0, 0.93563, 1.0], edges: { L: false, R: false, T: true, B: true } },
    { name: 'Rei',   box: [0.0175, 0.0, 1.0, 1.0],      edges: { L: false, R: true,  T: true, B: true } }
  ];
  for (const c of cases) {
    for (const roll of [-0.026, 0, 0.026]) {
      for (const offX of [-0.14, 0, 0.14]) {
        for (const offY of [-0.12, 0, 0.12]) {
          const res = computeSoloCharacterPlane(c.box, offX, offY, 1.068, roll);
          const reqX = Math.cos(roll) + Math.abs(Math.sin(roll)) / ASPECT + 0.024;
          const reqY = Math.cos(roll) + Math.abs(Math.sin(roll)) * ASPECT + 0.024;
          if (c.edges.L) assert.ok(res.offX <= res.scale - reqX + 1e-6, `${c.name} left edge leaked`);
          if (c.edges.R) assert.ok(res.offX >= -(res.scale - reqX) - 1e-6, `${c.name} right edge leaked`);
          if (c.edges.T) assert.ok(res.offY >= -(res.scale - reqY) - 1e-6, `${c.name} top edge leaked`);
          if (c.edges.B) assert.ok(res.offY <= res.scale - reqY + 1e-6, `${c.name} bottom edge leaked`);
        }
      }
    }
  }
});

test('Solo 2.5D rim lighting profiles & cloud-shadow gobo weights match Main Room parity with scene-accurate light directions', () => {
  // Emitters & BGs stay rim/gobo-free
  for (const id of [
    'solo_cin_bg', 'solo_cin_signature', 'solo_cin_halo', 'solo_cin_x_glitch',
    'solo_rei_bg', 'solo_rei_signature',
    'solo_shiro_bg', 'solo_shiro_window_cat'
  ]) {
    assert.equal(getLayerRimProfile(id).enabled, false, `${id} must have rim lighting disabled`);
    assert.equal(getLayerGoboWeight(id), 0, `${id} must have zero gobo weight`);
  }

  // Solo closed eyelids stay rim-free (no neon cutout outline inside the face) while matching
  // their parent *_head cloud-shadow gobo weight identically so no tinted patch border appears!
  for (const [blinkId, headId] of [
    ['solo_cin_blink', 'solo_cin_head'],
    ['solo_rei_blink', 'solo_rei_head'],
    ['solo_shiro_blink', 'solo_shiro_head']
  ]) {
    assert.equal(getLayerRimProfile(blinkId).enabled, false, `${blinkId} must have rim lighting disabled`);
    assert.equal(getLayerGoboWeight(blinkId), getLayerGoboWeight(headId), `${blinkId} gobo must match ${headId}`);
  }

  // Active character & prop layers receive lush 2.5D rim lighting & face-safe gobo
  for (const id of [
    'solo_cin_wing_l', 'solo_cin_wing_r', 'solo_cin_wings_hair', 'solo_cin_body', 'solo_cin_ear_l', 'solo_cin_ear_r', 'solo_cin_head', 'solo_cin_bangs', 'solo_cin_plush',
    'solo_rei_chime', 'solo_rei_backhair', 'solo_rei_body', 'solo_rei_head', 'solo_rei_bangs', 'solo_rei_fg_blossoms',
    'solo_shiro_fg_leaves', 'solo_shiro_lantern', 'solo_shiro_body', 'solo_shiro_ear_left', 'solo_shiro_ear_right', 'solo_shiro_head', 'solo_shiro_bangs', 'solo_shiro_plush'
  ]) {
    const rim = getLayerRimProfile(id);
    assert.equal(rim.enabled, true, `${id} must have 2.5D rim lighting enabled`);
    assert.ok(rim.thicknessPx >= 3.0, `${id} rim thickness should suit portrait scale`);
    assert.ok(getLayerGoboWeight(id) >= 0.40, `${id} must receive cloud-shadow gobo`);
  }

  // Split Cin wing/ear meshes match their parent rim & gobo lighting seamlessly
  assert.deepEqual(getLayerRimProfile('solo_cin_wing_l'), getLayerRimProfile('solo_cin_wings_hair'));
  assert.deepEqual(getLayerRimProfile('solo_cin_wing_r'), getLayerRimProfile('solo_cin_wings_hair'));
  assert.deepEqual(getLayerRimProfile('solo_cin_ear_l'), getLayerRimProfile('solo_cin_head'));
  assert.deepEqual(getLayerRimProfile('solo_cin_ear_r'), getLayerRimProfile('solo_cin_head'));
  assert.equal(getLayerGoboWeight('solo_cin_wing_l'), getLayerGoboWeight('solo_cin_wings_hair'));
  assert.equal(getLayerGoboWeight('solo_cin_wing_r'), getLayerGoboWeight('solo_cin_wings_hair'));
  assert.equal(getLayerGoboWeight('solo_cin_ear_l'), getLayerGoboWeight('solo_cin_head'));
  assert.equal(getLayerGoboWeight('solo_cin_ear_r'), getLayerGoboWeight('solo_cin_head'));

  // Heads stay face-safe (<= 0.50); hair/clothes/props receive richer gobo (>= 0.80)
  for (const headId of ['solo_cin_head', 'solo_rei_head', 'solo_shiro_head']) {
    const w = getLayerGoboWeight(headId);
    assert.ok(w >= 0.40 && w <= 0.50, `${headId} gobo weight should stay face-safe, got ${w}`);
  }
  assert.ok(getLayerGoboWeight('solo_rei_backhair') >= 0.90);
  assert.ok(getLayerGoboWeight('solo_shiro_body') >= 0.85);
  assert.ok(getLayerGoboWeight('solo_cin_wings_hair') >= 0.85);

  // Shiro's key rim light points toward her upper-left rainy window & lantern (-x, -y)
  const shiroEarRim = getLayerRimProfile('solo_shiro_ear_left');
  assert.deepEqual(shiroEarRim.haloDir, RIM_LIGHT_DIRS.haloShiroSolo);
  assert.ok(shiroEarRim.haloDir[0] < -0.5 && shiroEarRim.haloDir[1] < -0.5);
  // Rei's right moonlit shoji window delivers strong window rim
  assert.ok(getLayerRimProfile('solo_rei_backhair').win >= 1.1);
  // Cin's overhead halo delivers strong overhead rim on bangs & wings
  assert.ok(getLayerRimProfile('solo_cin_bangs').halo >= 1.0);
  // Cin Solo applies SOLO_EYE_RIG.center eye-socket narrowing
  assert.ok(html.includes('deformEyeSocketNarrowing(u,v,SOLO_EYE_RIG.center'));
});

test('SOLO_EYE_RIG eye-socket narrowing deforms solo portrait eyes cleanly without disturbing distant vertices', () => {
  for (const ch of ['left', 'center', 'right']) {
    const rig = SOLO_EYE_RIG[ch];
    assert.ok(rig && rig.eyes.length === 2, `SOLO_EYE_RIG.${ch} must define 2 eyes`);
    const eye = rig.eyes[0];
    // Sample a point slightly above eye center along local vertical axis -> should move closer to eye center when narrowing
    const testU = eye.cx;
    const testV = eye.cy - eye.ry * 0.55;
    const [nu, nv] = deformEyeSocketNarrowing(testU, testV, rig, 0.72);
    const distBefore = Math.hypot((testU - eye.cx) * (16 / 9), testV - eye.cy);
    const distAfter = Math.hypot((nu - eye.cx) * (16 / 9), nv - eye.cy);
    assert.ok(distAfter < distBefore, `Expected ${ch} eye socket vertex to narrow toward aperture center`);

    // Distant corner vertex must remain untouched
    const [fu, fv] = deformEyeSocketNarrowing(0.05, 0.95, rig, 0.72);
    assert.equal(fu, 0.05);
    assert.equal(fv, 0.95);
  }
});

test('Cin solo uses all ten supplied layers while Main Room Cin and Shiro/Rei solo pipelines retain full parity', () => {
  const vpDeclIdx = html.indexOf("const vpNode = document.getElementById('viewport');");
  const enterIdx = html.indexOf('function enterSoloCharacter(charKey)');
  assert.ok(vpDeclIdx > 0 && enterIdx > vpDeclIdx, 'vpNode must be declared before enterSoloCharacter');
  assert.equal(
    html.indexOf("const vpNode = document.getElementById('viewport');", vpDeclIdx + 10),
    -1,
    'vpNode should not be shadowed/re-declared later in the script'
  );

  const used = [...html.matchAll(/assets\/cin\/([\w.-]+)/g)].map(m => m[1]);
  assert.ok(html.includes('data-solo-switch="center"'));
  const soloRegistry = extractSlice('const SOLO_CHARACTER_SCENES = {', 'left: {');
  assert.ok(soloRegistry.includes('enabled: true'));
  assert.ok(soloRegistry.includes('layers: CIN_LAYERS'));
  assert.ok(html.includes('CIN_LAYERS.map'));
  for (const id of ['bg','signature','halo','head','body','blink','bangs','plush','wings_hair','x_glitch']) {
    assert.ok(used.includes('layer_cin_'+id+'.webp'));
    assert.ok(html.includes("part('"+id+"'"));
  }

  // Main Room Cin assets & layers must stay 100% preserved
  for (const mainAsset of [
    'assets/layer_center_backhair.webp',
    'assets/layer_center_body.webp',
    'assets/layer_center_head.webp',
    'assets/layer_center_iris.webp',
    'assets/layer_center_blink.webp',
    'assets/layer_center_bangs.webp',
    'assets/layer_center_halo.webp'
  ]) {
    assert.ok(html.includes(mainAsset), `Main Room Cin asset ${mainAsset} must remain preserved`);
    assert.ok(fs.existsSync(path.resolve(process.cwd(), mainAsset)), `Main Room Cin file ${mainAsset} must exist on disk`);
  }
  const cinDir = path.resolve(process.cwd(), 'assets/cin');
  for (const file of used) assert.ok(fs.statSync(path.join(cinDir, file)).size > 0);

  // Hoisted environment pipeline runs strictly BEFORE solo scene render branches
  const soloStartIdx = html.indexOf("if (soloState.displayChar === 'right' && meshes.solo_rei_bg");
  assert.ok(soloStartIdx > 0);
  for (const marker of [
    'lastSceneRim = computeSceneRimLights({',
    'lastDepthAtmos = stepDepthAtmosState(',
    'renderDepthAtmosTextures(depthAtmosState, lastDepthAtmos, t);',
    'ambientSoundEngine.update(lastAmbientMix, t);'
  ]) {
    const idx = html.indexOf(marker);
    assert.ok(idx > 0 && idx < soloStartIdx, `${marker} must run BEFORE solo scene branches`);
  }

  // Verify active solo render blocks (Rei & Shiro) call Tier 0/1/2 depth atmosphere, eye narrowing, and interleaved lyrics
  const reiStart = soloStartIdx;
  const shiroStart = html.indexOf("} else if (soloState.displayChar === 'left'", reiStart);
  const mainStart = html.indexOf('} else if (loadedCount > 0) {', shiroStart);
  assert.ok(reiStart > 0 && shiroStart > reiStart && mainStart > shiroStart);

  const blocks = [
    { name: 'Rei',   src: html.slice(reiStart, shiroStart), prep: 'const reiBgNeon = soloPrepareLyrics(', body: "updateMesh('solo_rei_body'",   fin: 'soloFinishLyrics(rBgSafe',    eye: 'SOLO_EYE_RIG.right' },
    { name: 'Shiro', src: html.slice(shiroStart, mainStart),prep: 'const shiroBgNeon = soloPrepareLyrics(', body: "updateMesh('solo_shiro_body'", fin: 'soloFinishLyrics(sBgSafe',    eye: 'SOLO_EYE_RIG.left' }
  ];
  for (const b of blocks) {
    assert.ok(b.src.includes('drawDepthAtmosPlane(0,'), `${b.name} must render Tier 0 back depth atmosphere`);
    assert.ok(b.src.includes('drawDepthAtmosPlane(1,'), `${b.name} must render Tier 1 mid depth atmosphere`);
    assert.ok(b.src.includes('drawDepthAtmosPlane(2,'), `${b.name} must render Tier 2 front depth atmosphere`);
    assert.ok(b.src.includes(`deformEyeSocketNarrowing(u, v, ${b.eye}`), `${b.name} must apply SOLO_EYE_RIG narrowing`);
    const pIdx = b.src.indexOf(b.prep);
    const bIdx = b.src.indexOf(b.body);
    const fIdx = b.src.indexOf(b.fin);
    assert.ok(pIdx > 0 && bIdx > pIdx && fIdx > bIdx, `Expected ${b.prep} < ${b.body} < ${b.fin}`);
  }

  // renderOverlayFX must NOT early-return after solo overlay FX (so lens bokeh, shafts, anamorphic bokeh & verse weather run!)
  const overlaySrc = extractSlice('function renderOverlayFX(', 'const HANDLE_LIST = [');
  assert.ok(overlaySrc.includes('const isSoloView = Boolean(soloState.displayChar);'));
});

test('Harsh character glows (uHover cutout neon outline, hold circular spotlight blob & solo foreground lyric stencil) are cleanly removed', () => {
  assert.equal(html.includes('rgb += uRimTint * rimFactor * uHover;'), false, 'uHover neon cutout glow must be removed from FS_SRC');
  assert.equal(html.includes('gl.uniform1f(locHover, hVal);'), false, 'updateMesh must not apply hVal hover glow');
  assert.equal(html.includes('const gAura = fxCtx.createRadialGradient(ax, ay, auraR * 0.06, ax, ay, auraR);'), false, 'Hold spotlight circular glow blob must be removed');
  const finishBlock = extractSlice('const soloFinishLyrics = (bgSafe, charPlane, bgNeon, bgGlitchAmt, tNow) => {', 'const soloCinePanX =');
  assert.equal(finishBlock.includes('drawLyricDepthLayer(bgSafe.offX, bgSafe.offY, bgSafe.scale, bgGlitchAmt * 0.28, tNow, edgeAlpha'), false, 'Close-up solo faces must not draw foreground lyric stencil outlines');
});

test('Solo character transition engine choreographs Main<->Solo and direct Solo<->Solo switches with single midpoint swap, velvet veil & clean settle', () => {
  // 1. Main Room -> Shiro (left): dolly zoom in, single swap at 0.42, arrival banner & settle
  const st = createSoloTransitionState();
  startSoloTransition(st, null, 'left');
  assert.equal(st.active, true);
  assert.equal(st.slideDir, 0);

  let swapCount = 0;
  let peakVeil = 0;
  let peakOutZoom = 0;
  let peakInCharZoom = 0;
  let peakBanner = 0;
  let lastSnap = stepSoloTransition(st, 0, {});

  for (let i = 0; i < 60; i++) {
    lastSnap = stepSoloTransition(st, 1 / 60, {});
    if (lastSnap.shouldSwap) swapCount++;
    peakVeil = Math.max(peakVeil, lastSnap.veilAlpha);
    peakOutZoom = Math.max(peakOutZoom, lastSnap.outZoom);
    peakInCharZoom = Math.max(peakInCharZoom, lastSnap.inCharZoom);
    peakBanner = Math.max(peakBanner, lastSnap.bannerAlpha);
  }
  assert.equal(swapCount, 1, 'Midpoint swap must trigger exactly once');
  assert.ok(peakVeil >= 0.85 && peakVeil <= 0.96, `Expected silky velvet veil peak, got ${peakVeil}`);
  assert.ok(peakOutZoom > 0.05, 'Entering solo should dolly-zoom Main Room toward character');
  assert.ok(peakInCharZoom > 0.06, 'Arriving solo portrait should ease in with hero zoom');
  assert.ok(peakBanner > 0.65, 'Editorial character nameplate should appear cleanly during arrival');
  assert.equal(lastSnap.active, false, 'Transition should settle cleanly after duration');
  assert.equal(lastSnap.veilAlpha, 0, 'Veil must clear completely at rest');
  assert.equal(lastSnap.bannerAlpha, 0, 'Nameplate must fade out completely at rest');

  // 2. Direct Solo -> Solo (Shiro left -> Rei right): rightward slideDir = +1, whip shutter blur
  startSoloTransition(st, 'left', 'right');
  assert.equal(st.slideDir, 1);
  const midRight = stepSoloTransition(st, 0.25, {});
  assert.ok(midRight.outPanX < 0, 'Outgoing character slides opposite to slideDir');
  assert.ok(Math.abs(midRight.shutterBlurX) > 0.1, 'Direct solo switch drives real horizontal shutter motion blur');

  // 3. Reverse Solo -> Solo (Rei right -> Shiro left): leftward slideDir = -1
  startSoloTransition(st, 'right', 'left');
  assert.equal(st.slideDir, -1);

  // 4. Solo -> Main Room + reducedMotion respects shorter duration & damped amplitudes
  const stRm = createSoloTransitionState();
  startSoloTransition(stRm, 'center', null, { reducedMotion: true });
  assert.ok(stRm.duration < 0.5);
  let rmSnap = stepSoloTransition(stRm, 0.22, { reducedMotion: true });
  assert.equal(rmSnap.meta.id, 'room');
  for (let i = 0; i < 20; i++) rmSnap = stepSoloTransition(stRm, 0.03, { reducedMotion: true });
  assert.equal(rmSnap.active, false);
  assert.equal(SOLO_TRANSITION_META.center.name, 'CIN');
});

test('stepSoloPortraitMicroLife delivers bounded gaze tilt, affectionate warmth, clean idle decay & reduced-motion damping', () => {
  const st = createSoloMicroLifeState();
  // Idle in Main Room stays strictly zero
  const roomSnap = stepSoloPortraitMicroLife(st, { charKey: null, pointerX: 0.9, holdPet: 1.0 }, 1 / 60);
  assert.equal(roomSnap.headTilt, 0);
  assert.equal(roomSnap.cheekBlush, 0);
  assert.equal(roomSnap.eyeWarmth, 0);

  // Petting Shiro in Solo mode smoothly builds warmth, tilt, nod, blush & earJoy within strict bounds
  let snap = roomSnap;
  for (let i = 0; i < 40; i++) {
    snap = stepSoloPortraitMicroLife(st, { charKey: 'left', pointerX: 0.85, pointerY: 0.5, holdPet: 0.9, pulse: 0.5 }, 1 / 60);
  }
  assert.ok(snap.headTilt > 0.008 && snap.headTilt <= 0.028, `headTilt out of natural bounds: ${snap.headTilt}`);
  assert.ok(snap.headNod > 0.002 && snap.headNod <= 0.012, `headNod out of natural bounds: ${snap.headNod}`);
  assert.ok(snap.eyeWarmth > 0.10 && snap.eyeWarmth <= 0.28, `eyeWarmth out of bounds: ${snap.eyeWarmth}`);
  assert.ok(snap.cheekBlush > 0.15 && snap.cheekBlush <= 0.42, `cheekBlush out of bounds: ${snap.cheekBlush}`);
  assert.ok(snap.earJoy > 0.015 && snap.earJoy <= 0.045, `earJoy out of bounds: ${snap.earJoy}`);

  // Releasing interaction smoothly decays affection & cheek blush toward zero
  for (let i = 0; i < 180; i++) {
    snap = stepSoloPortraitMicroLife(st, { charKey: 'left', pointerX: 0, pointerY: 0, holdPet: 0, pulse: 0 }, 1 / 60);
  }
  assert.ok(snap.cheekBlush < 0.04, `cheekBlush should decay cleanly at rest, got ${snap.cheekBlush}`);
  assert.ok(Math.abs(snap.headTilt) < 0.003, `headTilt should settle cleanly at rest, got ${snap.headTilt}`);

  // Reduced motion strictly damps micro-life tilt & eyeWarmth
  const stRm = createSoloMicroLifeState();
  let rmSnap = snap;
  for (let i = 0; i < 40; i++) {
    rmSnap = stepSoloPortraitMicroLife(stRm, { charKey: 'center', pointerX: 1.0, holdPet: 1.0, reducedMotion: true }, 1 / 60);
  }
  assert.ok(Math.abs(rmSnap.headTilt) < 0.012, `reducedMotion headTilt should stay softly damped, got ${rmSnap.headTilt}`);
  assert.ok(rmSnap.eyeWarmth < 0.12, `reducedMotion eyeWarmth should stay softly damped, got ${rmSnap.eyeWarmth}`);
  assert.equal(SOLO_PORTRAIT_ANCHORS.left.displayTitle, 'Shiro');
  assert.equal(SOLO_PORTRAIT_ANCHORS.center.displayTitle, 'Cin');
  assert.equal(SOLO_PORTRAIT_ANCHORS.right.displayTitle, 'Rei');
});

test('Anti-AI-Slop UI invariants: no pill-in-pill Solo bar, no purple-cyan mode gradient, no neon badge halo/orb, no thick vertical nameplate stripe, WebGL context recovery present', () => {
  const soloCss = extractSlice('/* Unified Architectural Scene Switcher Bar', '@media (prefers-reduced-motion: reduce)');
  assert.equal(soloCss.includes('border-radius: 999px'), false, 'Scene switcher must not use 999px pill-in-pill capsules');
  assert.equal(soloCss.includes('linear-gradient(135deg, rgba(168, 85, 247'), false, 'Mode button must not use purple-cyan neon gradient');
  assert.equal(soloCss.includes('box-shadow: 0 0 14px rgba(168, 85, 247'), false, 'Mode button must not emit neon purple box-shadow');
  assert.equal(soloCss.includes('rgba(192, 132, 252'), false, 'Scene bar must not use neon purple glow borders');

  const badgeCss = extractSlice('#charBadge {', '/* Lyric Search & LRC Editor */');
  assert.equal(badgeCss.includes('introHaloBurst'), false, '#charBadge must not have radial neon halo burst');
  assert.equal(badgeCss.includes('introRuleBead'), false, '#charBadge must not have glowing neon orb bead');
  assert.equal(badgeCss.includes('drop-shadow(0 0 30px'), false, '#charBadge must not have 30px neon drop-shadow');
  assert.equal(badgeCss.includes('text-transform: uppercase'), false, '#charBadge title should use natural case without shouting');

  const overlaySrc = extractSlice('function renderOverlayFX(', 'const HANDLE_LIST = [');
  assert.equal(overlaySrc.includes('meta.subtitle.toUpperCase()'), false, 'Transition nameplate subtitle must not shout in all-caps');
  assert.equal(overlaySrc.includes('const ruleH = Math.round(44 * scaleU);'), false, 'Transition nameplate must not draw thick vertical left accent stripe');
  assert.ok(html.includes("glCanvas.addEventListener('webglcontextlost'"), 'WebGL context lost handler must be registered');
  assert.ok(html.includes("glCanvas.addEventListener('webglcontextrestored'"), 'WebGL context restored handler must be registered');
});




test('Room return masks the frame swap without a reverse zoom, shake or overlays', () => {
  for (const char of ['left','right']) for (const fps of [18,30,60,144]) for (const reducedMotion of [true,false]) {
    const st=createSoloTransitionState();
    startSoloTransition(st,char,null,{reducedMotion});
    let swaps=0, previous=0;
    for(let i=0; i<fps*2; i++){
      const f=stepSoloTransition(st,1/fps,{reducedMotion});
      if(f.shouldSwap){
        swaps++;
        assert.equal(previous,1);
        assert.equal(f.veilAlpha,1);
      }
      assert.ok(f.swapped ? f.veilAlpha<=previous : f.veilAlpha>=previous);
      for(const key of ['inBgZoom','inCharZoom','outZoom','outPanY','inRoll','outRoll','inCharLiftY','ribbonAlpha','bannerAlpha','scopeBoost','shutterBlurZoom']){
        assert.equal(f[key],0,key);
      }
      previous=f.veilAlpha;
    }
    assert.equal(swaps,1);
    assert.equal(previous,0);
    assert.equal(st.active,false);
  }
});

test('Solo Cin decorative signature stays permanently visible during lyrics, blink texture mask eliminates stray corner halos, and Main Room draws blink under bangs', () => {
  // 1. Solo Cin decorative signature must never fade out when lyrics are active
  assert.equal(html.includes("part('signature',still,.32+high*.37,lyricFrame ? .03 : .96,bg)"), false, 'Solo Cin signature must not drop to 0.03 when lyrics are active');
  assert.equal(html.includes("if(id==='signature')c.globalAlpha=line?0:1;"), false, '2D fallback Cin signature must not hide on active lyric line');
  assert.ok(html.includes("part('signature',still,.36+high*.40+pulse*.24,cSigAlpha,bg)"), 'Solo Cin signature should breathe smoothly on every frame');

  // 2. computeBlinkMaskFactor preserves 100% eye-center opacity while erasing box edges & stray corner smudges
  const cinBox = [0.57375, 0.31556, 0.81937, 0.52222];
  const cinEye0 = SOLO_EYE_RIG.center.eyes[0];
  const cinEyeLu = (cinEye0.cx - cinBox[0]) / (cinBox[2] - cinBox[0]);
  const cinEyeLv = (cinEye0.cy - cinBox[1]) / (cinBox[3] - cinBox[1]);
  assert.equal(computeBlinkMaskFactor(cinEyeLu, cinEyeLv, cinBox, SOLO_EYE_RIG.center, 1.0, true), 1, 'Eye center must stay 100% opaque');
  assert.equal(computeBlinkMaskFactor(0.09, 0.14, cinBox, SOLO_EYE_RIG.center, 1.0, true), 0, 'Stray Cin top-left hairclip circle must be erased');
  assert.equal(computeBlinkMaskFactor(0.0, 0.5, cinBox, SOLO_EYE_RIG.center, 1.0, true), 0, 'Box border must be strictly zero alpha');
  assert.equal(computeBlinkMaskFactor(cinEyeLu, cinEyeLv, cinBox, SOLO_EYE_RIG.center, 0.15, true), 0, 'Low-alpha lavender airbrush fringe must be stripped');

  const reiBox = [0.53875, 0.35556, 0.73813, 0.56778];
  assert.equal(computeBlinkMaskFactor(0.96, 0.13, reiBox, SOLO_EYE_RIG.right, 1.0, true), 0, 'Stray Rei top-right corner smudge must be erased');

  // 3. Main Room draws *_blink strictly BEFORE *_bangs for all 3 characters
  for (const ch of ['left', 'right', 'center']) {
    const bIdx = html.indexOf(`updateMesh('${ch}_blink'`);
    const fIdx = html.indexOf(`updateMesh('${ch}_bangs'`);
    assert.ok(bIdx > 0 && fIdx > bIdx, `Main Room ${ch}_blink must draw before ${ch}_bangs`);
  }
});

