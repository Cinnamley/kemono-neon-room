'use strict';
// 2D overlay FX, tech props, butterflies, mouse parallax & bone drag

  // =========================================================================
  // 7. OVERLAY FX (AUDIO-REACTIVE TECH PROPS + AMBIENT BUTTERFLIES & WIREFRAME)
  // =========================================================================
  const phoneRipples = [];
  const butterflies = Array.from({ length: 7 }, (_, i) => ({
    x: 0.12 + (i * 0.13) % 0.80,
    y: 0.18 + ((i * 0.27) % 0.58),
    vx: 0.007 + (i % 3) * 0.003,
    phase: i * 1.4,
    size: 5.5 + (i % 3) * 2.2,
    alpha: 0.28 + (i % 3) * 0.14
  }));

  const bokehOrbs = Array.from({ length: 9 }, (_, i) => ({
    x: (i * 0.13 + 0.06) % 1.0,
    y: (i * 0.19 + 0.10) % 0.85,
    r: 16 + (i % 4) * 14,
    vx: (i % 2 === 0 ? 1 : -1) * (0.003 + (i % 3) * 0.0015),
    phase: i * 1.15,
    hue: i % 3 === 0 ? '216, 180, 254' : (i % 3 === 1 ? '192, 132, 252' : '165, 180, 252')
  }));

  const motes = Array.from({ length: 26 }, (_, i) => ({
    x: (i * 0.071 + 0.52) % 1.0,
    y: (i * 0.137) % 0.85,
    r: 1.0 + (i % 3) * 0.9,
    vy: 0.008 + (i % 4) * 0.004,
    phase: i * 0.9
  }));

  function uvToScreen(u, v, offX, offY, scale, W, H, applyFisheye = true) {
    let ndcX = (u * 2 - 1) * scale + offX;
    let ndcY = (1 - v * 2) * scale + offY;
    if (Math.abs(lastCamRoll) > 0.00005) {
      const c = Math.cos(lastCamRoll);
      const s = Math.sin(lastCamRoll);
      const pxA = ndcX * ASPECT;
      ndcX = (pxA * c - ndcY * s) / ASPECT;
      ndcY = pxA * s + ndcY * c;
    }
    if (applyFisheye && lastActiveFishK > 0.0001) {
      const asp = (W > 2 && H > 2) ? (W / H) : ASPECT;
      [ndcX, ndcY] = projectNdcThroughFisheye(ndcX, ndcY, lastActiveFishK, asp);
    }
    return [(ndcX * 0.5 + 0.5) * W, (0.5 - ndcY * 0.5) * H];
  }

  const MESH_COLORS = {
    bg_vines: '#60a5fa',
    center_ear_L: '#f472b6', center_ear_R: '#f472b6', center_halo: '#38bdf8',
    center_head: '#e879f9', center_iris: '#60a5fa', center_bangs: '#d8b4fe', center_blink: '#f0abfc',
    center_body: '#a78bfa', center_backhair: '#818cf8',
    left_ear_L: '#fb7185', left_ear_R: '#fb7185', left_head: '#f472b6',
    left_iris: '#f472b6', left_bangs: '#fbcfe8', left_blink: '#fda4af',
    left_hoodie: '#ec4899', left_plush: '#f9a8d4', left_tail: '#34d399',
    right_ear_L: '#c084fc', right_ear_R: '#c084fc', right_head: '#a855f7',
    right_iris: '#a78bfa', right_bangs: '#c4b5fd', right_blink: '#ddd6fe',
    right_body: '#8b5cf6', right_backhair: '#818cf8', right_tail: '#2dd4bf',
    fg_headphones: '#38bdf8', fg_laptop: '#38bdf8'
  };

  function drawWireframes(W, H) {
    fxCtx.save();
    fxCtx.lineWidth = 0.85;
    for (const def of LAYER_DEFS) {
      if (def.id === 'bg_room' || def.id === 'fg_duvet' || !layerVisible[def.id]) continue;
      const m = meshes[def.id];
      if (!m || !m.tex) continue;
      fxCtx.strokeStyle = MESH_COLORS[def.id] || '#c084fc';
      fxCtx.globalAlpha = 0.42;
      const pos = m.posArr, gx = m.gx, gy = m.gy;
      const ox = m.lastOffX, oy = m.lastOffY, sc = m.lastScale;
      const toX = (nx) => ((nx * sc + ox) * 0.5 + 0.5) * W;
      const toY = (ny) => (0.5 - (ny * sc + oy) * 0.5) * H;

      fxCtx.beginPath();
      for (let iy = 0; iy <= gy; iy += 2) {
        for (let ix = 0; ix <= gx; ix++) {
          const k = (iy * (gx + 1) + ix) * 2;
          const sx = toX(pos[k]), sy = toY(pos[k + 1]);
          if (ix === 0) fxCtx.moveTo(sx, sy); else fxCtx.lineTo(sx, sy);
        }
      }
      for (let ix = 0; ix <= gx; ix += 2) {
        for (let iy = 0; iy <= gy; iy++) {
          const k = (iy * (gx + 1) + ix) * 2;
          const sx = toX(pos[k]), sy = toY(pos[k + 1]);
          if (iy === 0) fxCtx.moveTo(sx, sy); else fxCtx.lineTo(sx, sy);
        }
      }
      fxCtx.stroke();
    }
    fxCtx.restore();
  }

  const directorState = createMusicDirectorState();
  const bpmState = createBpmTrackerState();
  const socialBond = createSocialBondState();
  const spectrumTriggerState = createSpectrumTriggerState();
  const cinemaDirectorState = createCinemaDirectorState();
  const cameraMotionBlurState = createCameraMotionBlurState();
  const trackIntroState = createTrackIntroState();
  const verseEnvState = createVerseEnvironmentState();
  let lastTriggerRes = stepSpectrumTriggerEngine(spectrumTriggerState, null, audioState, 0.016, { enabled: false });
  let lastCineFx = stepCinemaDirector(cinemaDirectorState, lastTriggerRes, directorState, audioState, 0.016, { enabled: false });
  let lastMotionBlur = { velX: 0, velY: 0, velZoom: 0, velRoll: 0, mag: 0, focalProtect: 0.48, shutterChroma: 0 };
  let lastTrackIntro = stepTrackIntro(trackIntroState, 0.016, {});
  let lastVerseEnv = stepVerseEnvironmentDirector(verseEnvState, { playing: false }, 0.016, { enabled: cfg.verseEnv });
  const songPcmEnvCache = new Map();
  const songStructureCache = new Map();
  let activeSongStructure = null;
  let activeStructureKey = '';
  let activeStructureSeed = 0;
  let structureScanStatus = 'idle';
  let structureScanSeq = 0;
  let lastStructureSnap = lookupStructureAtTime(null, 0);
  let effectiveAtmosTarget = null;
  let effectiveWeatherMode = cfg.weatherMode;
  let effectiveWeatherIntensity = cfg.weatherIntensity;
  let effectiveCinemaLook = cfg.cinemaLook;
  let lastCineParams = computeCinematicPipelineParams(cfg.fxCinematic, { filtersMaster: cfg.filtersMaster, cinemaScope: cfg.cinemaScope });
  const opticalDofState = createOpticalDofState();
  let lastOpticalDof = stepOpticalDofState(opticalDofState, 0.016, { filtersMaster: cfg.filtersMaster, fxDof: cfg.fxDof, mode: cfg.dofFocusMode, isSoftwareGl: IS_SOFTWARE_GL });
  let lastSceneRim = computeSceneRimLights({ filtersMaster: cfg.filtersMaster, fxRimLight: cfg.fxRimLight, glow: cfg.glow });
  const depthAtmosState = createDepthAtmosState(2026);
  let lastDepthAtmos = stepDepthAtmosState(depthAtmosState, 0.016, { filtersMaster: cfg.filtersMaster, fxDepthAtmos: cfg.fxDepthAtmos, particles: cfg.particles, isSoftwareGl: IS_SOFTWARE_GL });
  const pointerDofHover = { prop: null, char: null, win: false };
  let lastDropFx = computeDropShowVisuals(directorState, audioState, 0, 0, false, 1.0);
  const windowWeatherState = createWindowWeatherState();
  let lastWeatherFx = { weatherDim: 0, lightningFlash: 0, weatherLabel: 'Quang đãng' };
  const getLocalHourFloat = () => {
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  };
  let liveAtmosTarget = computeCircadianAtmosphere(getLocalHourFloat(), cfg.timeMode);
  const smoothAtmos = {
    nightFactor: liveAtmosTarget.nightFactor,
    starVisibility: liveAtmosTarget.starVisibility,
    skyTint: [...liveAtmosTarget.skyTint],
    rayTint: [...liveAtmosTarget.rayTint],
    shadowTint: [...liveAtmosTarget.shadowTint],
    hiTint: [...liveAtmosTarget.hiTint],
    weatherDim: 0
  };
  let atmosClockAccum = 1.0;
  let lastClockKey = '';
  const dropShockwaves = [];
  const reducedMotionMq = !fullMotion && (typeof window !== 'undefined' && window.matchMedia)
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  let prefersReducedMotion = Boolean(reducedMotionMq && reducedMotionMq.matches);
  if (reducedMotionMq && reducedMotionMq.addEventListener) {
    reducedMotionMq.addEventListener('change', (e) => { prefersReducedMotion = Boolean(e.matches); });
  }


  function renderSoloReiOverlayFX(W, H, t, dt, bass, vocal, high, drop) {
    const mb = soloReiFx.moonMix;
    const holdBoost = holdState.vals.right || 0;
    const speedMult = 1.0 + mb * 0.85 + drop * 0.50 + holdBoost * 0.35;

    fxCtx.save();
    fxCtx.globalCompositeOperation = 'screen';

    // 1. Drifting Lavender Sakura Petals tumbling diagonally from the moonlit window
    for (let i = 0; i < soloReiFx.petals.length; i++) {
      const p = soloReiFx.petals[i];
      p.u += (p.vx * speedMult + Math.sin(t * 1.1 + p.phase) * 0.008) * dt;
      p.v += (p.vy * speedMult + Math.cos(t * 0.9 + p.phase) * 0.005) * dt;
      p.rot += p.vrot * dt;
      if (p.u < -0.05) p.u = 1.05;
      if (p.v > 1.05) { p.v = -0.05; p.u = 0.25 + ((p.u + 0.43) % 0.85); }
      const x = p.u * W, y = p.v * H;
      const s = p.size * (W / 1280) * (1.0 + mb * 0.18);
      const a = (0.24 + 0.26 * Math.sin(t * 1.8 + p.phase) + mb * 0.22) * cfg.glow;
      fxCtx.save();
      fxCtx.translate(x, y);
      fxCtx.rotate(p.rot);
      fxCtx.fillStyle = `rgba(${p.col}, ${Math.min(0.88, a).toFixed(3)})`;
      fxCtx.beginPath();
      fxCtx.ellipse(0, 0, s * 1.45, s * 0.72, 0, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }

    // 2. Glowing White-Violet Butterflies fluttering smoothly across the scene
    const bfCount = mb > 0.35 ? soloReiFx.butterflies.length : 4;
    for (let i = 0; i < bfCount; i++) {
      const b = soloReiFx.butterflies[i];
      b.u += (b.vx * (1 + mb * 0.55) + Math.sin(t * 0.9 + b.phase) * 0.010) * dt;
      b.v += (b.vy + Math.cos(t * 1.3 + b.phase) * 0.012) * dt;
      if (b.u < -0.05) b.u = 1.05;
      if (b.u > 1.05) b.u = -0.05;
      if (b.v < 0.08) b.v = 0.88;
      if (b.v > 0.92) b.v = 0.12;
      const x = b.u * W, y = b.v * H;
      const s = b.size * (W / 1280);
      const flap = 0.32 + 0.68 * Math.abs(Math.sin(t * 6.2 + b.phase));
      const a = (0.34 + 0.28 * flap + mb * 0.24 + vocal * 0.18) * cfg.glow;
      fxCtx.save();
      fxCtx.translate(x, y);
      fxCtx.rotate(Math.atan2(b.vy, b.vx) * 0.35);
      fxCtx.fillStyle = `rgba(${b.col}, ${Math.min(0.92, a).toFixed(3)})`;
      // Left & right glowing wings
      fxCtx.beginPath();
      fxCtx.ellipse(-s * 0.6 * flap, -s * 0.25, s * 0.9 * flap, s * 0.55, -0.45, 0, Math.PI * 2);
      fxCtx.ellipse(s * 0.6 * flap, -s * 0.25, s * 0.9 * flap, s * 0.55, 0.45, 0, Math.PI * 2);
      fxCtx.ellipse(-s * 0.4 * flap, s * 0.35, s * 0.6 * flap, s * 0.38, 0.35, 0, Math.PI * 2);
      fxCtx.ellipse(s * 0.4 * flap, s * 0.35, s * 0.6 * flap, s * 0.38, -0.35, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }

    // 3. Soft Violet Eye-Aura Shimmer + Slot-0/Drop Piercing Glowing Eyes (blink-synced!)
    const eyeVis = Math.max(0, soloReiFx.lastIrisAlpha);
    const reiEg = liveEyeGlowState.right;
    const reiDramaticGlow = reiEg ? reiEg.auraAlpha : 0;
    const reiAuraScale = reiEg ? reiEg.auraScale : 1.0;
    if (eyeVis > 0.05 && cfg.glow > 0.05 && reiDramaticGlow > 0.02) {
      const bm = meshes.solo_rei_head;
      const ox = bm ? bm.lastOffX : 0, oy = bm ? bm.lastOffY : 0, sc = bm ? bm.lastScale : 1;
      const str = (reiDramaticGlow * 0.68) * eyeVis * cfg.glow;
      const reiEyes = soloReiFx.liveEyes || [[0.592, 0.505], [0.682, 0.435]];
      for (const [eu, ev] of reiEyes) {
        if (!Number.isFinite(eu) || !Number.isFinite(ev)) continue;
        const [ex, ey] = uvToScreen(eu, ev, ox, oy, sc, W, H);
        const R = Math.max(12, W * 0.036 * sc * reiAuraScale);
        if (!Number.isFinite(ex) || !Number.isFinite(ey) || !Number.isFinite(R) || R <= 2) continue;
        const g = fxCtx.createRadialGradient(ex, ey, 2, ex, ey, R);
        g.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.84, str * 0.46).toFixed(3)})`);
        g.addColorStop(0.35, `rgba(192, 132, 252, ${Math.min(0.76, str * 0.58).toFixed(3)})`);
        g.addColorStop(1, 'rgba(192, 132, 252, 0)');
        fxCtx.fillStyle = g;
        fxCtx.beginPath();
        fxCtx.arc(ex, ey, R, 0, Math.PI * 2);
        fxCtx.fill();
      }
    }

    // 3B. Glass Wind Chime Moonlight Glint (locked to pendulum swing!)
    if (layerVisible.solo_rei_chime && cfg.glow > 0.05) {
      const cm = meshes.solo_rei_chime;
      const cox = cm ? cm.lastOffX : 0, coy = cm ? cm.lastOffY : 0, csc = cm ? cm.lastScale : 1;
      const [cu, cv] = rotPoint(0.868, 0.145, 0.868, 0.0, soloReiFx.chimeAngle);
      const [cx, cy] = uvToScreen(cu, cv, cox, coy, csc, W, H);
      const cPulse = 0.72 + 0.28 * Math.sin(t * 2.4) + high * 0.38 + Math.abs(soloReiFx.chimeVel) * 0.65 + mb * 0.40;
      const cr = Math.min(W, H) * (0.095 + mb * 0.035 + high * 0.020) * csc;
      const cg = fxCtx.createRadialGradient(cx, cy, 0, cx, cy, cr);
      cg.addColorStop(0, `rgba(245, 240, 255, ${Math.min(0.65, 0.22 * cPulse * cfg.glow).toFixed(3)})`);
      cg.addColorStop(0.45, `rgba(196, 181, 253, ${Math.min(0.42, 0.14 * cPulse * cfg.glow).toFixed(3)})`);
      cg.addColorStop(1, 'rgba(196, 181, 253, 0)');
      fxCtx.fillStyle = cg;
      fxCtx.beginPath(); fxCtx.arc(cx, cy, cr, 0, Math.PI * 2); fxCtx.fill();
    }

    // 4. Interactive Expanding Moonlight & Chime Rings
    for (let i = soloReiFx.rings.length - 1; i >= 0; i--) {
      const rg = soloReiFx.rings[i];
      rg.r += (rg.maxR - rg.r) * (1 - Math.exp(-dt * 5.2)) + dt * 0.036;
      rg.alpha -= dt * 1.35;
      if (rg.alpha <= 0.01) { soloReiFx.rings.splice(i, 1); continue; }
      fxCtx.strokeStyle = `rgba(${rg.col}, ${Math.max(0, rg.alpha).toFixed(3)})`;
      fxCtx.lineWidth = Math.max(1.2, 2.8 * rg.alpha * (W / 1280));
      fxCtx.beginPath();
      fxCtx.arc(rg.u * W, rg.v * H, rg.r * W, 0, Math.PI * 2);
      fxCtx.stroke();
    }

    // 5. Interactive Burst Petals / Stars / Mini Butterflies
    for (let i = soloReiFx.bursts.length - 1; i >= 0; i--) {
      const p = soloReiFx.bursts[i];
      p.u += p.vx * dt;
      p.v += p.vy * dt;
      p.vy += (p.kind === 'butterfly' ? -0.015 : 0.032) * dt;
      p.rot += 1.6 * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0.01) { soloReiFx.bursts.splice(i, 1); continue; }
      const x = p.u * W, y = p.v * H;
      const s = p.size * (W / 1280) * (0.55 + 0.45 * p.life);
      fxCtx.fillStyle = `rgba(${p.col}, ${Math.min(0.95, p.life).toFixed(3)})`;
      if (p.kind === 'butterfly') {
        const fl = 0.35 + 0.65 * Math.abs(Math.sin(t * 11.0 + i));
        fxCtx.beginPath();
        fxCtx.ellipse(x - s * fl, y, s * 1.2 * fl, s * 0.7, -0.4, 0, Math.PI * 2);
        fxCtx.ellipse(x + s * fl, y, s * 1.2 * fl, s * 0.7, 0.4, 0, Math.PI * 2);
        fxCtx.fill();
      } else if (p.kind === 'star') {
        fxCtx.beginPath();
        fxCtx.moveTo(x, y - s * 1.6);
        fxCtx.quadraticCurveTo(x, y, x + s * 1.6, y);
        fxCtx.quadraticCurveTo(x, y, x, y + s * 1.6);
        fxCtx.quadraticCurveTo(x, y, x - s * 1.6, y);
        fxCtx.quadraticCurveTo(x, y, x, y - s * 1.6);
        fxCtx.fill();
      } else {
        fxCtx.save();
        fxCtx.translate(x, y);
        fxCtx.rotate(p.rot);
        fxCtx.beginPath();
        fxCtx.ellipse(0, 0, s * 1.35, s * 0.68, 0, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }
    }

    // 6. Gentle petting blossoms while holding on Rei
    if (holdBoost > 0.25 && Math.random() < dt * 8.0) {
      spawnSoloReiBurst(0.62 + (Math.random() - 0.5) * 0.24, 0.34 + Math.random() * 0.14, 'petal', 1);
    }

    fxCtx.restore();
  }

  function renderSoloShiroOverlayFX(W, H, t, dt, bass, vocal, high, drop) {
    const glow = Math.max(0.28, cfg.glow);
    const sb = soloShiroFx.starlightMix;
    const holdPet = holdState.vals.left || 0;

    fxCtx.save();

    // 1. Delicate dreamy rain streaks outside the left bedroom window
    fxCtx.lineCap = 'round';
    for (const r of soloShiroFx.rain) {
      r.v += r.speed * dt;
      r.u -= r.speed * 0.14 * dt;
      if (r.v > 0.54 || r.u < 0.01) {
        r.v = 0.02 + Math.random() * 0.08;
        r.u = 0.04 + Math.random() * 0.34;
      }
      const x1 = r.u * W, y1 = r.v * H;
      const x2 = (r.u - r.len * 0.16) * W, y2 = (r.v + r.len) * H;
      const rainGrad = fxCtx.createLinearGradient(x1, y1, x2, y2);
      rainGrad.addColorStop(0, 'rgba(244, 224, 255, 0)');
      rainGrad.addColorStop(1, `rgba(244, 224, 255, ${(r.alpha * (0.75 + sb * 0.35)).toFixed(3)})`);
      fxCtx.strokeStyle = rainGrad;
      fxCtx.lineWidth = Math.max(1.0, W * 0.0010);
      fxCtx.beginPath();
      fxCtx.moveTo(x1, y1);
      fxCtx.lineTo(x2, y2);
      fxCtx.stroke();
    }

    // 2. Warm pastel starlight halo from the swinging hanging lantern (parallax + roll synced!)
    fxCtx.globalCompositeOperation = 'screen';
    const lm = meshes.solo_shiro_lantern;
    const lox = lm ? lm.lastOffX : 0, loy = lm ? lm.lastOffY : 0, lsc = lm ? lm.lastScale : 1;
    const [lu, lv] = rotPoint(0.136, 0.295, 0.140, 0.0, soloShiroFx.lanternAngle);
    const [lx, ly] = uvToScreen(lu, lv, lox, loy, lsc, W, H);
    const lPulse = 0.88 + Math.sin(t * 2.1) * 0.10 + vocal * 0.22 + sb * 0.45;
    const lanternR = Math.min(W, H) * (0.26 + sb * 0.11 + bass * 0.03) * lsc;
    const lanternGrad = fxCtx.createRadialGradient(lx, ly, 0, lx, ly, lanternR);
    lanternGrad.addColorStop(0, `rgba(255, 244, 214, ${(0.28 * lPulse * glow).toFixed(3)})`);
    lanternGrad.addColorStop(0.35, `rgba(255, 198, 224, ${(0.18 * lPulse * glow).toFixed(3)})`);
    lanternGrad.addColorStop(1, 'rgba(255, 198, 224, 0)');
    fxCtx.fillStyle = lanternGrad;
    fxCtx.beginPath();
    fxCtx.arc(lx, ly, lanternR, 0, Math.PI * 2);
    fxCtx.fill();

    // 3. Soft sleepy pink eye shimmer + Slot-0/Drop Piercing Glowing Eyes (blink-synced & head-transform locked!)
    const irisA = soloShiroFx.lastIrisAlpha;
    const shiroEg = liveEyeGlowState.left;
    const shiroDramaticGlow = shiroEg ? shiroEg.auraAlpha : 0;
    const shiroAuraScale = shiroEg ? shiroEg.auraScale : 1.0;
    if (irisA > 0.05 && shiroDramaticGlow > 0.02) {
      const hm = meshes.solo_shiro_head;
      const hox = hm ? hm.lastOffX : 0, hoy = hm ? hm.lastOffY : 0, hsc = hm ? hm.lastScale : 1;
      const eyeShimmer = (shiroDramaticGlow * 0.68) * irisA * glow;
      const shiroEyes = soloShiroFx.liveEyes || [[0.585, 0.440], [0.700, 0.360]];
      for (const [eu, ev] of shiroEyes) {
        if (!Number.isFinite(eu) || !Number.isFinite(ev)) continue;
        const [ex, ey] = uvToScreen(eu, ev, hox, hoy, hsc, W, H);
        const er = Math.min(W, H) * 0.038 * hsc * shiroAuraScale;
        if (!Number.isFinite(ex) || !Number.isFinite(ey) || !Number.isFinite(er) || er <= 1) continue;
        const eg = fxCtx.createRadialGradient(ex, ey, 0, ex, ey, er);
        eg.addColorStop(0, `rgba(255, 245, 252, ${Math.min(0.84, eyeShimmer * 0.52).toFixed(3)})`);
        eg.addColorStop(0.36, `rgba(255, 192, 224, ${Math.min(0.76, eyeShimmer * 0.64).toFixed(3)})`);
        eg.addColorStop(1, 'rgba(255, 192, 224, 0)');
        fxCtx.fillStyle = eg;
        fxCtx.beginPath();
        fxCtx.arc(ex, ey, er, 0, Math.PI * 2);
        fxCtx.fill();
      }
    }

    // 4. Lazy floating pastel stars & warm dust motes
    for (const m of soloShiroFx.motes) {
      m.v -= m.speed * dt * (0.65 + sb * 0.75 + high * 0.45);
      m.u += Math.sin(t * 0.7 + m.phase) * 0.004 * dt;
      if (m.v < -0.04) { m.v = 1.04; m.u = Math.random(); }
      const mx = m.u * W, my = m.v * H;
      const tw = 0.45 + 0.55 * Math.sin(t * 2.4 + m.phase);
      const a = Math.min(0.82, (0.18 + sb * 0.24 + high * 0.18) * tw * glow);
      if (m.kind === 'star') {
        const sr = m.r * (1.2 + sb * 0.45);
        fxCtx.fillStyle = `rgba(${m.col}, ${a.toFixed(3)})`;
        fxCtx.beginPath();
        fxCtx.moveTo(mx, my - sr * 1.9);
        fxCtx.quadraticCurveTo(mx, my, mx + sr * 1.9, my);
        fxCtx.quadraticCurveTo(mx, my, mx, my + sr * 1.9);
        fxCtx.quadraticCurveTo(mx, my, mx - sr * 1.9, my);
        fxCtx.quadraticCurveTo(mx, my, mx, my - sr * 1.9);
        fxCtx.fill();
      } else {
        fxCtx.fillStyle = `rgba(${m.col}, ${(a * 0.72).toFixed(3)})`;
        fxCtx.beginPath();
        fxCtx.arc(mx, my, m.r, 0, Math.PI * 2);
        fxCtx.fill();
      }
    }

    // 5. Cozy petting hearts while holding on Shiro
    if (holdPet > 0.25) {
      soloShiroFx.petEmitTimer += dt;
      if (soloShiroFx.petEmitTimer > 0.22) {
        soloShiroFx.petEmitTimer = 0;
        spawnSoloShiroBurst(0.56 + (Math.random() - 0.5) * 0.18, 0.36 + (Math.random() - 0.5) * 0.10, 'heart', 2);
      }
    } else {
      soloShiroFx.petEmitTimer = 0;
    }

    // 6. Interactive hotspot rings
    for (let i = soloShiroFx.rings.length - 1; i >= 0; i--) {
      const rg = soloShiroFx.rings[i];
      rg.r += (rg.maxR - rg.r) * Math.min(1, dt * 5.2);
      rg.alpha -= dt * 1.35;
      if (rg.alpha <= 0.01) { soloShiroFx.rings.splice(i, 1); continue; }
      fxCtx.strokeStyle = `rgba(${rg.col}, ${(rg.alpha * 0.85).toFixed(3)})`;
      fxCtx.lineWidth = Math.max(1.6, W * 0.0018);
      fxCtx.beginPath();
      fxCtx.arc(rg.u * W, rg.v * H, rg.r * Math.min(W, H), 0, Math.PI * 2);
      fxCtx.stroke();
    }

    // 7. Interactive star & pastel heart bursts
    for (let i = soloShiroFx.bursts.length - 1; i >= 0; i--) {
      const p = soloShiroFx.bursts[i];
      p.u += p.vx * dt;
      p.v += p.vy * dt;
      p.vx *= Math.exp(-dt * 2.1);
      p.vy *= Math.exp(-dt * 1.9);
      p.rot += p.vrot * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0.01) { soloShiroFx.bursts.splice(i, 1); continue; }
      const px0 = p.u * W, py0 = p.v * H;
      const sz = p.size * (0.55 + p.life * 0.55);
      fxCtx.save();
      fxCtx.translate(px0, py0);
      fxCtx.rotate(p.rot);
      fxCtx.fillStyle = `rgba(${p.col}, ${(p.life * 0.90).toFixed(3)})`;
      if (p.kind === 'heart') {
        const hs = sz * 0.65;
        fxCtx.beginPath();
        fxCtx.moveTo(0, hs * 0.65);
        fxCtx.bezierCurveTo(-hs * 1.25, -hs * 0.25, -hs * 0.75, -hs * 1.25, 0, -hs * 0.45);
        fxCtx.bezierCurveTo(hs * 0.75, -hs * 1.25, hs * 1.25, -hs * 0.25, 0, hs * 0.65);
        fxCtx.fill();
      } else {
        fxCtx.beginPath();
        fxCtx.moveTo(0, -sz * 1.3);
        fxCtx.quadraticCurveTo(0, 0, sz * 1.3, 0);
        fxCtx.quadraticCurveTo(0, 0, 0, sz * 1.3);
        fxCtx.quadraticCurveTo(0, 0, -sz * 1.3, 0);
        fxCtx.quadraticCurveTo(0, 0, 0, -sz * 1.3);
        fxCtx.fill();
      }
      fxCtx.restore();
    }

    fxCtx.restore();
  }

  // All offsets are in normalized scene coordinates, before per-layer edge guards.
  function advancePortraitShot(s, input, dt) {
    const unit = n => Math.min(1,Math.max(0,Number(n)||0));
    const delta = Math.max(0,Math.min(.08,dt));
    const side = input.char==='left' ? -1 : input.char==='right' ? 1 : 0;
    const solo = side!==0 || input.char==='center';
    const mode = Math.round(input.mode);
    const bpm = input.playing && input.confidence>.35 ? Math.max(64,Math.min(176,input.bpm||96)) : 84;
    s.phase = ((s.phase||0)+delta*bpm*Math.PI/480)%(Math.PI*2);
    const phase=s.phase;
    const relax=1-unit(input.hold);
    const cam = mode && input.auto && !input.reduced ? relax*(input.lyric?.68:1) : 0;
    const express = solo && !input.reduced ? unit(input.expression)*relax : 0;
    const vocal = input.playing ? unit(input.voice) : 0;
    const kick = input.playing ? unit(input.kick) : 0;
    const treble = input.playing ? unit(input.high) : 0;
    const wide = input.section==='drop_show'||input.section==='peak';
    const close = mode===3;
    const sweep = mode===2;
    const arc = Math.sin(phase);
    const swing = side || 1;
    const targetZoom = close ? .112 : sweep ? .055 : wide ? .014 : input.section==='build' ? .074 : .043;
    const strength = cam*(solo?1:.82);
    const targets = {
      zoom:strength*(targetZoom+(close?.009:.013)*(1-Math.cos(phase))+.012*vocal),
      x:strength*swing*((sweep?.064:close?.013:.032)*arc+.008*unit(Math.abs(input.pan))*Math.sign(input.pan||0)),
      y:strength*((solo?-.014:0)+.011*Math.sin(phase*2+.55)-.006*vocal),
      roll:strength*swing*(sweep?.008:.003)*Math.sin(phase+.52),
      tilt:express*(side<0 ? -.022*vocal+.012*Math.sin(phase*2) : .018*Math.sin(phase*3)+.012*treble),
      nod:express*(side<0 ? .006*vocal+.003*kick : .007*kick),
      ear:express*(side<0 ? .036*vocal : .065*treble),
      hug:side<0 ? express*(.10+.25*vocal+.13*kick) : 0,
      tail:side>0 ? express*(.05*Math.sin(phase*3-.7)+.052*kick) : 0,
      wind:express*(side<0 ? .024*Math.sin(phase*2)+.012*vocal : .036*Math.sin(phase*3)+.02*treble),
      aura:express*(.26+.46*vocal+.26*treble)
    };
    if(input.mv && mode===1 && cam){
      const m=input.mv;
      targets.zoom=strength*(m.zoom+.009*vocal);
      targets.x=strength*swing*(m.x+.005*arc);
      targets.y=strength*(m.y-.005*vocal);
      targets.roll=strength*swing*m.roll;
    }
    const change = s.side!==side || s.char!==input.char;
    s.char=input.char;
    for(const key in targets) {
      const motion = key==='x'||key==='y'||key==='roll'||key==='zoom';
      const speed = motion ? (input.hold || !cam ? 7 : input.mv && mode===1 ? 6 : 2.5) : key==='ear' ? 13 : key==='hug' ? 4 : 8;
      const old = change && !motion ? 0 : s[key]||0;
      s[key]=input.reduced || (!motion && !solo)
        ? 0 : old+(targets[key]-old)*(-Math.expm1(-delta*speed));
    }
    s.side=side;
    return s;
  }
  const portraitShot = {};

  function paintPortraitLights(c,W,H,t,s) {
    if(!s.side || !s.aura || !cfg.particles || !cfg.filtersMaster || prefersReducedMotion) return;
    const left=s.side<0;
    const size=Math.min(W,H);
    c.save();
    c.globalCompositeOperation='screen';
    c.translate(left?0:W,0);
    c.scale(left?1:-1,1);
    const tint=left?'#ffc478':'#81e9ff';
    const glow=c.createRadialGradient(.1*W,.2*H,0,.1*W,.2*H,.39*size);
    glow.addColorStop(0,tint);
    glow.addColorStop(1,left?'rgba(255,120,62,0)':'rgba(80,135,255,0)');
    c.globalAlpha=s.aura*.30;
    c.fillStyle=glow;
    c.fillRect(0,0,.1*W+.4*size,.2*H+.4*size);
    c.strokeStyle=tint;
    c.fillStyle=left?'#fff2ca':'#d8ffff';
    for(let i=0;i<9;i++){
      const p=(t*(left?.058:.094)+i*.618)%1;
      const x=W*(.04+.18*(i%4)/4+.03*Math.sin(p*6.28+i)+s.x*.32);
      const y=H*(left?1-p:p);
      const r=size*(.003+.0015*(i%3))*(1+s.aura*.5);
      c.save();
      c.translate(x,y);
      c.globalAlpha=s.aura*Math.sin(p*Math.PI);
      if(left){
        c.rotate(.3*Math.sin(t+i));
        c.beginPath();
        for(let k=0;k<8;k++){
          const a=k*Math.PI/4, d=k%2?r*.34:r*1.55;
          c.lineTo(Math.cos(a)*d,Math.sin(a)*d);
        }
        c.closePath(); c.fill();
      }else{
        c.rotate(2*Math.sin(p*5+i));
        c.beginPath(); c.ellipse(0,0,r*.48,r*1.42,0,0,2*Math.PI); c.fill();
        c.beginPath(); c.arc(0,0,r*2.1,p*6,p*6+3.7);
        c.lineWidth=Math.max(1,r*.18); c.stroke();
      }
      c.restore();
    }
    c.restore();
  }

  // Prism uses the track clock for words and the smoothed analyser for the room.
  function prismWord(time, start, end, voice) {
    if (!(end > start && time >= start && time < end)) return null;
    const p = (time-start)/(end-start);
    return { p, light: Math.sin(Math.PI*p)**0.55 * (0.52+0.48*Math.min(1,Math.max(0,voice))) };
  }

  function paintWordTrail(c, word, time, width, size, voice, tall) {
    if (!cfg.filtersMaster || !cfg.wordTrail || prefersReducedMotion || !(width>0)) return;
    const cue = prismWord(time, word.start, word.end, voice);
    if (!cue) return;
    const x = width*cue.p, y = size*(tall ? 0.32 : 0.44);
    const radius = Math.max(2,Math.min(size*.057,width*.11));
    c.save();
    c.shadowBlur=0;
    c.globalAlpha *= cfg.wordTrail*cue.light;
    const g=c.createLinearGradient(x-width*.56,0,x+radius,0);
    g.addColorStop(0,'rgba(178,110,255,0)');
    g.addColorStop(.52,'#d794ff');
    g.addColorStop(.89,'#62f8ff');
    g.addColorStop(1,'white');
    c.fillStyle=g;
    if (tall) {
      // Tint only the ink, preserving the space between letters.
      c.globalCompositeOperation='source-atop';
      c.fillRect(0,-size,x,size*2);
    } else {
      c.fillRect(0,y,x,Math.max(1,size*.026));
      c.fillStyle='#efffff';
      c.translate(x,y);
      c.rotate(Math.PI*.25);
      c.fillRect(-radius,-radius,2*radius,2*radius);
    }
    c.restore();
  }

  function prismLevels(a, gain) {
    const level = v => Math.min(1,Math.max(0,(Number(v)||0)*gain));
    const low=level(.65*a.bassEnv+.35*a.subEnv), mid=level(a.vocalEnv), high=level(a.highEnv);
    const kick=level(a.kickHit), drop=level(a.dropIntensity);
    return {low,mid,high,kick,drop,energy:Math.max(low,mid,high,kick*.7,drop*.6)};
  }

  function paintPrismRoom(c,W,H,t,a,frame) {
    if (!cfg.filtersMaster || !cfg.prismRoom || !cfg.audio || prefersReducedMotion ||
        !(a.playing || a.weActive || (weMedia.active && weMedia.playing))) return;
    const {low,mid,high,kick,drop,energy}=prismLevels(a,cfg.audio);
    if (energy<.012 || W<2 || H<2) return;
    const word=frame?.chunk?.words?.[frame.activeWordIdx];
    const cue=word && !frame.isIdleDemo && !frame.isWhisper && cfg.showLyrics && cfg.wordTrail
      ? prismWord(frame.adjT,word.start,word.end,mid) : null;
    const songLight=cue ? cue.light*cfg.wordTrail : 0;
    const n=IS_SOFTWARE_GL ? 24 : 48;
    c.save();
    c.globalCompositeOperation='screen';
    c.lineCap='round';
    for (const side of [-1,1]) {
      c.save();
      c.translate(side===1?W:0,H);
      c.scale(-side,-1);
      const pan=1+side*.25*(a.stereoPan||0);
      const power=Math.min(1,energy*cfg.prismRoom*pan);
      const reach=W*(.29+.10*low+.055*drop);
      const wash=c.createRadialGradient(0,0,0,0,0,reach);
      wash.addColorStop(0,side<0?'#9251ff':'#16e4ff');
      wash.addColorStop(1,'rgba(32,38,120,0)');
      c.fillStyle=wash;
      c.globalAlpha=power*(.23+.22*low+.14*kick);
      c.fillRect(0,0,reach,reach);
      const ink=c.createLinearGradient(0,0,reach,0);
      ink.addColorStop(0,side<0?'#ff85d9':'#5effeb');
      ink.addColorStop(.5,side<0?'#9084ff':'#669aff');
      ink.addColorStop(1,'rgba(138,112,255,0)');
      c.strokeStyle=ink;
      for (let layer=0;layer<(IS_SOFTWARE_GL?2:3);layer++) {
        c.beginPath();
        for(let i=0;i<=n;i++) {
          const u=i/n, bin=u*23, j=Math.floor(bin);
          const v=Math.min(1,cfg.audio*(a.spec24[j]+(a.spec24[Math.min(23,j+1)]-a.spec24[j])*(bin-j)));
          const wave=Math.sin(11*u-2*t+layer*.84+side*.5);
          const lift=.04+.13*low+.05*kick+.085*mid+.08*songLight;
          const y=H*(.025+(1-u)*(.065+lift*(.68+.32*wave)+v*.115+layer*.017));
          const x=reach*u;
          if (!i) c.moveTo(x,y); else c.lineTo(x,y);
          if (!layer && cfg.particles && i%3===1 && high>.03) {
            c.fillStyle='#afffff';
            c.globalAlpha=power*high*(1-u);
            const r=H*(.0015+.003*v);
            c.fillRect(x,y+H*.12*((t*.45+i*.37)%1),r,r);
          }
        }
        c.globalAlpha=power*(layer===0?.82:layer===1?.35:.15);
        c.lineWidth=Math.max(1,H*(layer===0?.002:.003+layer*.003));
        c.stroke();
      }
      if (songLight>0) {
        const x=reach*cue.p, y=H*(.02+.055*Math.sin(Math.PI*cue.p));
        const r=H*(.016+.033*mid);
        const halo=c.createRadialGradient(x,y,0,x,y,r);
        halo.addColorStop(0,'#ffffff');
        halo.addColorStop(.22,side<0?'#ff91ed':'#71fff3');
        halo.addColorStop(1,'rgba(122,85,255,0)');
        c.globalAlpha=power*songLight;
        c.fillStyle=halo;
        c.fillRect(x-r,y-r,r*2,r*2);
      }
      c.restore();
    }
    c.restore();
  }

  function drawSoloEyeCatchlights(W, H, t) {
    const ch = soloState.displayChar;
    if (!ch || !cfg.filtersMaster) return;
    const rawStr = Math.max(0, Math.min(1.5, Number(cfg.fxEyeCatch ?? 0.85) || 0));
    if (rawStr <= 0.005) return;
    const rig = SOLO_EYE_RIG[ch];
    if (!rig || !rig.eyes || !rig.eyes.length) return;
    const headId = ch === 'left' ? 'solo_shiro_head' : (ch === 'right' ? 'solo_rei_head' : 'solo_cin_head');
    const hm = meshes[headId];
    if (!hm || !layerVisible[headId]) return;
    const blinkVal = (lastVisualCraft && lastVisualCraft.blink) ? (lastVisualCraft.blink[ch] || 0) : 0;
    if (blinkVal >= 0.86) return;
    const openVis = 1.0 - smoothstep(0.42, 0.86, blinkVal);
    if (openVis <= 0.02) return;
    const mx = prefersReducedMotion ? 0 : Math.max(-1, Math.min(1, mouse.x || 0));
    const my = prefersReducedMotion ? 0 : Math.max(-1, Math.min(1, mouse.y || 0));
    const high = Math.max(0, Math.min(1.2, audioState.highEnv * cfg.audio));
    const alphaBase = Math.min(0.42, rawStr * openVis * (0.24 + high * 0.09));
    if (alphaBase <= 0.008) return;

    let eyePts = null;
    if (ch === 'center' && liveEyeGlowState.center && liveEyeGlowState.center.eyes && liveEyeGlowState.center.eyes.length === 2) {
      eyePts = liveEyeGlowState.center.eyes.map((ep, idx) => ({ u: ep.u, v: ep.v, rx: rig.eyes[idx].rx, ry: rig.eyes[idx].ry }));
    } else if (ch === 'right' && soloReiFx.liveEyes && soloReiFx.liveEyes.length === 2) {
      eyePts = soloReiFx.liveEyes.map((pt, idx) => ({ u: pt[0], v: pt[1], rx: rig.eyes[idx].rx, ry: rig.eyes[idx].ry }));
    } else if (ch === 'left' && soloShiroFx.liveEyes && soloShiroFx.liveEyes.length === 2) {
      eyePts = soloShiroFx.liveEyes.map((pt, idx) => ({ u: pt[0], v: pt[1], rx: rig.eyes[idx].rx, ry: rig.eyes[idx].ry }));
    } else {
      eyePts = rig.eyes.map(e => ({ u: e.cx, v: e.cy, rx: e.rx, ry: e.ry }));
    }

    const tintRgb = ch === 'left' ? '224, 240, 255' : (ch === 'right' ? '236, 224, 255' : '216, 246, 255');
    const shimmer = 0.88 + 0.12 * Math.sin(t * 2.4 + (ch === 'right' ? 1.5 : 0.4));
    fxCtx.save();
    fxCtx.globalCompositeOperation = 'screen';
    for (let i = 0; i < eyePts.length; i++) {
      const ep = eyePts[i];
      const [ex, ey] = uvToScreen(ep.u, ep.v, hm.lastOffX, hm.lastOffY, hm.lastScale, W, H);
      const rX = Math.max(4, W * ep.rx * hm.lastScale);
      const rY = Math.max(4, H * ep.ry * hm.lastScale);
      // Parallax corneal reflection sits slightly opposite gaze shift for realistic lens depth
      const px = ex + (-0.18 + mx * 0.24) * rX;
      const py = ey + (-0.22 + my * 0.20) * rY;
      const paneW = rX * 0.24;
      const paneH = rY * 0.20;
      const aMain = alphaBase * shimmer;
      fxCtx.save();
      fxCtx.translate(px, py);
      fxCtx.rotate(rig.tilt * 0.35 - 0.18);
      const gPane = fxCtx.createRadialGradient(0, 0, paneW * 0.08, 0, 0, Math.max(paneW, paneH) * 1.45);
      gPane.addColorStop(0, `rgba(255, 255, 255, ${(aMain * 0.92).toFixed(3)})`);
      gPane.addColorStop(0.45, `rgba(${tintRgb}, ${(aMain * 0.55).toFixed(3)})`);
      gPane.addColorStop(1, `rgba(${tintRgb}, 0)`);
      fxCtx.fillStyle = gPane;
      fxCtx.beginPath();
      fxCtx.ellipse(0, 0, paneW * 1.35, paneH * 1.15, 0, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();

      // Delicate lower iris caustic crescent
      const cx2 = ex + (0.14 - mx * 0.12) * rX;
      const cy2 = ey + (0.28 - my * 0.10) * rY;
      const rSub = Math.max(2.5, rX * 0.30);
      const gSub = fxCtx.createRadialGradient(cx2, cy2, rSub * 0.1, cx2, cy2, rSub);
      gSub.addColorStop(0, `rgba(${tintRgb}, ${(aMain * 0.42).toFixed(3)})`);
      gSub.addColorStop(1, `rgba(${tintRgb}, 0)`);
      fxCtx.fillStyle = gSub;
      fxCtx.beginPath();
      fxCtx.ellipse(cx2, cy2, rSub * 1.15, rSub * 0.55, rig.tilt * 0.4, 0, Math.PI * 2);
      fxCtx.fill();
    }
    fxCtx.restore();
  }

  function renderOverlayFX(t, dt, lyricFrame, propOffX, propOffY, fgScale, bgOffX, bgOffY, bgScale) {
    const W = fxCanvas.width;
    const H = fxCanvas.height;
    fxCtx.clearRect(0, 0, W, H);

    const glow = cfg.glow;
    const sub   = audioState.subEnv * cfg.audio;
    const bass  = audioState.bassEnv * cfg.audio;
    const vocal = audioState.vocalEnv * cfg.audio;
    const high  = audioState.highEnv * cfg.audio;
    const drop  = audioState.dropIntensity * cfg.audio;
    const stereoLBoost = 1.0 - audioState.stereoPan * 0.28;
    const stereoRBoost = 1.0 + audioState.stereoPan * 0.28;
    const dFx = lastDropFx;

    if(cfg.mvMode&&cfg.filtersMaster&&!prefersReducedMotion&&!hasCustomAudio&&!(weMedia.active&&!audioState.playing)){
      const frame=mvFrame(activeBuiltinTrackId,audioEl.currentTime);
      const tint=cinWorld(activeBuiltinTrackId,audioEl.currentTime,frame,audioState.spec24,bass,high);
      cinGrade(fxCtx,W,H,tint);
      mvLens(fxCtx,W,H,frame,cfg.wordAccent*(1-holdState.progress));
    }
    paintPortraitLights(fxCtx,W,H,t,portraitShot);
    paintPrismRoom(fxCtx,W,H,t,audioState,lyricFrame);
    if(lyricFrame && cfg.filtersMaster && cfg.showLyrics && cfg.particles && !prefersReducedMotion &&
        !lyricFrame.isWhisper && !lyricFrame.isIdleDemo){
      drawWordWings(fxCtx,W,H,lyricFrame.chunk.words,lyricFrame.adjT,
        cfg.wordAccent*lyricFrame.chunkAlpha*(1-holdState.progress),IS_SOFTWARE_GL);
    }
    const isSoloView = Boolean(soloState.displayChar);
    if (soloState.displayChar === 'right') {
      renderSoloReiOverlayFX(W, H, t, dt, bass, vocal, high, drop);
    } else if (soloState.displayChar === 'left') {
      renderSoloShiroOverlayFX(W, H, t, dt, bass, vocal, high, drop);
    }
    if (isSoloView) {
      drawSoloEyeCatchlights(W, H, t);
    }

    if (!isSoloView && glow > 0.01) {
      fxCtx.save();
      fxCtx.globalCompositeOperation = 'screen';

      // 0. Glowing Character Eye Aura Bloom during Background (Slot 0) Lyrics & Drop Show (pixel-locked & blink-synced!)
      for (const ch of ['left', 'center', 'right']) {
        const eg = liveEyeGlowState[ch];
        if (!eg || eg.auraAlpha <= 0.008 || !eg.eyes.length) continue;
        const irisId = `${ch}_iris`;
        if (!layerVisible[irisId]) continue;
        const im = meshes[irisId];
        if (!im) continue;
        const eyeRgb = CHAR_META[ch].eyeRgb || '216, 180, 254';
        for (let ei = 0; ei < eg.eyes.length; ei++) {
          const ep = eg.eyes[ei];
          const [ex, ey] = uvToScreen(ep.u, ep.v, im.lastOffX, im.lastOffY, im.lastScale, W, H);
          const fishMag = lastActiveFishK > 0.0001 ? (1.0 + lastActiveFishK * 0.42) : 1.0;
          const outerR = Math.max(10, W * ep.r * im.lastScale * fishMag * 1.95 * eg.auraScale);
          const coreR  = Math.max(4,  W * ep.r * im.lastScale * fishMag * 0.70 * eg.auraScale);
          // Soft colored outer eye bloom bleeding gently over dimmed lashes/bangs
          const gOuter = fxCtx.createRadialGradient(ex, ey, coreR * 0.15, ex, ey, outerR);
          const aOut = Math.min(0.82, eg.auraAlpha * 0.62) * (1-.72*aurora.mix);
          gOuter.addColorStop(0,    `rgba(255, 255, 255, ${(aOut * 0.78).toFixed(3)})`);
          gOuter.addColorStop(0.28, `rgba(${eyeRgb}, ${(aOut * 0.88).toFixed(3)})`);
          gOuter.addColorStop(0.62, `rgba(${eyeRgb}, ${(aOut * 0.30).toFixed(3)})`);
          gOuter.addColorStop(1,    `rgba(${eyeRgb}, 0)`);
          fxCtx.fillStyle = gOuter;
          fxCtx.beginPath(); fxCtx.arc(ex, ey, outerR, 0, Math.PI * 2); fxCtx.fill();
        }
      }

      // 1. Headphones Cat-Angel LED Aura + Sub-Bass & Stereo-Left Concentric Ripples
      const hpMesh = meshes.fg_headphones;
      const hpOffX = hpMesh ? hpMesh.lastOffX : propOffX;
      const hpOffY = hpMesh ? hpMesh.lastOffY : propOffY;
      const hpScale = hpMesh ? hpMesh.lastScale : fgScale;
      if (layerVisible.fg_headphones) {
        const [hx, hy] = uvToScreen(0.039, 0.896, hpOffX, hpOffY, hpScale, W, H);
        const hpBoost = propFx.hpBoost;
        const lowDrive = (sub * 0.58 + bass * 0.42) * stereoLBoost;
        const hr = W * (0.036 + ((lowDrive * 0.032 + drop * 0.014) * cfg.bgFg) + hpBoost * 0.030);
        const g1 = fxCtx.createRadialGradient(hx, hy, hr * 0.08, hx, hy, hr);
        const a1 = Math.min(0.88, (0.14 + (lowDrive * 0.52 + drop * 0.18) * cfg.bgFg + hpBoost * 0.42) * glow);
        g1.addColorStop(0, `rgba(243, 224, 255, ${a1})`);
        g1.addColorStop(0.45, `rgba(192, 132, 252, ${a1 * 0.58})`);
        g1.addColorStop(1, 'rgba(192, 132, 252, 0)');
        fxCtx.fillStyle = g1;
        fxCtx.beginPath(); fxCtx.arc(hx, hy, hr, 0, Math.PI * 2); fxCtx.fill();

        for (let i = phoneRipples.length - 1; i >= 0; i--) {
          const rp = phoneRipples[i];
          rp.r += dt * (rp.speed || 0.155);
          rp.alpha -= dt * (rp.fade || 1.42);
          if (rp.alpha <= 0.01) { phoneRipples.splice(i, 1); continue; }
          const ringCol = rp.col || '216, 180, 254';
          fxCtx.strokeStyle = `rgba(${ringCol}, ${(rp.alpha * Math.min(1.2, glow)).toFixed(3)})`;
          fxCtx.lineWidth = Math.max(1.2, W * (rp.width || 0.0019));
          fxCtx.beginPath();
          fxCtx.arc(hx, hy, W * rp.r, 0, Math.PI * 2);
          fxCtx.stroke();
        }
      }

      // 2. Laptop Cat-Angel LED Aura + Stereo-Right Ambient Duvet Glow Spill + 14-Band Holographic Pixel EQ
      const lpMesh = meshes.fg_laptop;
      const lpOffX = lpMesh ? lpMesh.lastOffX : propOffX;
      const lpOffY = lpMesh ? lpMesh.lastOffY : propOffY;
      const lpScale = lpMesh ? lpMesh.lastScale : fgScale;
      if (layerVisible.fg_laptop) {
        const sweepActive = propFx.laptopSweep >= 0;
        const sweepBoost = sweepActive ? Math.sin(Math.min(1, propFx.laptopSweep) * Math.PI) : 0;
        const hiDrive = (high * 0.55 + vocal * 0.45) * stereoRBoost;
        const [lx, ly] = uvToScreen(0.958, 0.760, lpOffX, lpOffY, lpScale, W, H);
        const lr = W * (0.044 + hiDrive * 0.028 + drop * 0.012 + sweepBoost * 0.028);
        const g2 = fxCtx.createRadialGradient(lx, ly, lr * 0.1, lx, ly, lr);
        const a2 = Math.min(0.84, (0.12 + (hiDrive * 0.40 + bass * 0.18 + drop * 0.14) + sweepBoost * 0.32) * glow);
        g2.addColorStop(0, `rgba(243, 232, 255, ${a2})`);
        g2.addColorStop(0.5, `rgba(168, 85, 247, ${a2 * 0.48})`);
        g2.addColorStop(1, 'rgba(168, 85, 247, 0)');
        fxCtx.fillStyle = g2;
        fxCtx.beginPath(); fxCtx.arc(lx, ly, lr, 0, Math.PI * 2); fxCtx.fill();

        // Soft ambient laptop light spill reflecting across nearby foreground duvet folds
        const [spX, spY] = uvToScreen(0.842, 0.875, lpOffX, lpOffY, lpScale, W, H);
        const spR = W * (0.095 + hiDrive * 0.024 + drop * 0.015 + sweepBoost * 0.025);
        const gSpill = fxCtx.createRadialGradient(spX, spY, spR * 0.05, spX, spY, spR);
        const aSpill = Math.min(0.28, (0.055 + hiDrive * 0.10 + bass * 0.05 + drop * 0.06 + sweepBoost * 0.10) * glow);
        gSpill.addColorStop(0, `rgba(196, 181, 253, ${aSpill})`);
        gSpill.addColorStop(0.55, `rgba(139, 92, 246, ${aSpill * 0.42})`);
        gSpill.addColorStop(1, 'rgba(139, 92, 246, 0)');
        fxCtx.fillStyle = gSpill;
        fxCtx.beginPath(); fxCtx.ellipse(spX, spY, spR * 1.15, spR * 0.55, -0.18, 0, Math.PI * 2); fxCtx.fill();

        // 3. Laptop Lid Real-Time 14-Band Pixel Equalizer (with drop hue shift & subtle mirror-glow reflection)
        const [eqX0, eqY0] = uvToScreen(0.896, 0.912, lpOffX, lpOffY, lpScale, W, H);
        const [eqX1, eqY1] = uvToScreen(0.975, 0.910, lpOffX, lpOffY, lpScale, W, H);
        const eqW = eqX1 - eqX0;
        const barMaxH = H * 0.072;
        const barCount = 14;
        const step = eqW / barCount;
        const barW = Math.max(2, step * 0.72);
        fxCtx.shadowColor = drop > 0.35 ? 'rgba(165, 216, 255, 0.95)' : 'rgba(216, 180, 254, 0.9)';
        fxCtx.shadowBlur = (8 + drop * 6) * glow;
        for (let k = 0; k < barCount; k++) {
          const val = audioState.eqSmooth[k] * cfg.audio;
          const idle = 0.08 + 0.05 * Math.sin(t * 1.8 + k * 0.65);
          const waveK = sweepActive ? Math.max(0, 1.0 - Math.abs((k / (barCount - 1)) - propFx.laptopSweep) * 4.5) : 0;
          const h = Math.max(2, Math.min(barMaxH, (idle + val * 0.98 + waveK * 0.72) * barMaxH));
          const bx = eqX0 + k * step;
          const by = eqY0 + (eqY1 - eqY0) * (k / barCount);
          const grad = fxCtx.createLinearGradient(bx, by, bx, by - h);
          if (waveK > 0.25 || (drop > 0.38 && k >= 8)) {
            grad.addColorStop(0, `rgba(125, 211, 252, ${0.74 * Math.min(1.4, glow)})`);
          } else {
            grad.addColorStop(0, `rgba(196, 181, 253, ${0.58 * Math.min(1.4, glow)})`);
          }
          grad.addColorStop(1, `rgba(255, 250, 255, ${0.96 * Math.min(1.2, glow)})`);
          fxCtx.fillStyle = grad;
          fxCtx.fillRect(bx, by - h, barW, h);
          // Delicate soft downward reflection under laptop EQ bars
          const refH = Math.max(1.5, h * 0.24);
          fxCtx.fillStyle = `rgba(196, 181, 253, ${(0.20 * Math.min(1.2, glow)).toFixed(3)})`;
          fxCtx.fillRect(bx, by + 1, barW, refH);
          const ph = Math.max(h + 2, Math.min(barMaxH + 3, (idle + audioState.eqPeak[k] * cfg.audio * 0.98 + waveK * 0.75) * barMaxH));
          fxCtx.fillStyle = `rgba(245, 235, 255, ${0.90 * Math.min(1.2, glow)})`;
          fxCtx.fillRect(bx, by - ph - 2, barW, Math.max(1.5, H * 0.0025));
        }
        // Ultra-fine translucent holographic stereo waveform ribbon hovering gently above the laptop EQ
        if (eqW > 24 && glow > 0.05) {
          fxCtx.beginPath();
          const ribbonPts = 22;
          const ribBaseY = (eqY0 + eqY1) * 0.5 - barMaxH * 1.14;
          const ribAmp = H * (0.006 + Math.min(0.014, (hiDrive * 0.009 + bass * 0.005) * cfg.audio));
          for (let i = 0; i <= ribbonPts; i++) {
            const f = i / ribbonPts;
            const eqIdx = Math.min(13, Math.floor(f * 13));
            const env = Math.sin(f * Math.PI);
            const rx = eqX0 + eqW * f;
            const waveY = Math.sin(f * Math.PI * 3.0 + t * 4.4 + audioState.stereoPan * 1.4) * (0.35 + audioState.eqSmooth[eqIdx] * 0.9) * ribAmp * env;
            const ry = ribBaseY + waveY;
            if (i === 0) fxCtx.moveTo(rx, ry);
            else fxCtx.lineTo(rx, ry);
          }
          fxCtx.strokeStyle = drop > 0.35
            ? `rgba(186, 230, 253, ${(0.52 * Math.min(1.1, glow)).toFixed(3)})`
            : `rgba(233, 213, 255, ${(0.44 * Math.min(1.1, glow)).toFixed(3)})`;
          fxCtx.lineWidth = Math.max(1.0, W * 0.0010);
          fxCtx.stroke();
        }
        fxCtx.shadowBlur = 0;
      }

      // 4. Center Halo Ambient + Vocal/Treble Resonance Glow + Orbiting Celestial Glint & Chime Ripples
      const haloMesh = meshes.center_halo;
      if (layerVisible.center_halo) {
        const halOffX = haloMesh ? haloMesh.lastOffX : propOffX * 0.78;
        const halOffY = haloMesh ? haloMesh.lastOffY : propOffY * 0.78;
        const halScale = haloMesh ? haloMesh.lastScale : fgScale;
        const [halX, halY] = uvToScreen(rig.center.halo.x, rig.center.halo.y + springs.cHaloY.x, halOffX, halOffY, halScale, W, H);
        const halTilt = -0.36 + springs.cHaloR.x;
        const halAudio = vocal * 0.55 + high * 0.30 + drop * 0.45;
        const halR = W * (0.105 + Math.sin(t * 1.3) * 0.008 + halAudio * 0.016 + Math.max(0, springs.haloRipple.x) * 0.025);
        const g3 = fxCtx.createRadialGradient(halX, halY, halR * 0.05, halX, halY, halR);
        const a3 = Math.min(0.62, (0.12 + Math.sin(t * 1.3) * 0.04 + halAudio * 0.22 + Math.max(0, springs.haloRipple.x) * 0.22) * glow);
        g3.addColorStop(0, `rgba(235, 226, 255, ${a3})`);
        g3.addColorStop(0.55, `rgba(167, 139, 250, ${a3 * 0.38})`);
        g3.addColorStop(1, 'rgba(139, 92, 246, 0)');
        fxCtx.fillStyle = g3;
        fxCtx.beginPath(); fxCtx.ellipse(halX, halY, halR * 1.15, halR * 0.52, halTilt, 0, Math.PI * 2); fxCtx.fill();

        // Orbiting specular starlight glint tracing the tilted halo ring (brightens on vocal & treble hits)
        const orbAng = t * 1.15 + audioState.beatPhase * 0.12;
        const oxL = Math.cos(orbAng) * halR * 0.78;
        const oyL = Math.sin(orbAng) * halR * 0.28;
        const ct = Math.cos(halTilt), st = Math.sin(halTilt);
        const gx = halX + oxL * ct - oyL * st;
        const gy = halY + oxL * st + oyL * ct;
        const glintR = W * (0.0085 + 0.003 * Math.sin(t * 4.2) + halAudio * 0.0045);
        const gGlint = fxCtx.createRadialGradient(gx, gy, 0, gx, gy, glintR);
        gGlint.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.92, (0.52 + halAudio * 0.35) * glow)})`);
        gGlint.addColorStop(0.45, `rgba(186, 230, 253, ${Math.min(0.60, (0.28 + halAudio * 0.24) * glow)})`);
        gGlint.addColorStop(1, 'rgba(186, 230, 253, 0)');
        fxCtx.fillStyle = gGlint;
        fxCtx.beginPath(); fxCtx.arc(gx, gy, glintR, 0, Math.PI * 2); fxCtx.fill();

        // Expanding luminous halo chime rings on Cinnamley tap/hold & chorus treble sparkles
        for (const hc of propFx.haloChimes) {
          const ease = 1 - Math.pow(1 - hc.p, 3);
          const fade = Math.max(0, 1 - hc.p) * Math.min(1.1, glow);
          fxCtx.strokeStyle = `rgba(224, 242, 254, ${(0.58 * fade).toFixed(3)})`;
          fxCtx.lineWidth = Math.max(1.0, (2.2 - hc.p * 1.4) * (W / 1400));
          fxCtx.beginPath();
          fxCtx.ellipse(halX, halY, halR * (0.88 + ease * 0.65), halR * (0.34 + ease * 0.25), halTilt, 0, Math.PI * 2);
          fxCtx.stroke();
        }
      }

      // 5. Top-Left Hanging Neon Cross & Glowing Butterfly Ornament Audio-Reactive Ambient Pulse
      const vineMesh = meshes.bg_vines;
      if (layerVisible.bg_vines) {
        const vOffX = vineMesh ? vineMesh.lastOffX : bgOffX;
        const vOffY = vineMesh ? vineMesh.lastOffY : bgOffY;
        const vScale = vineMesh ? vineMesh.lastScale : bgScale;
        const neonOrnaments = [
          { u: 0.193, v: 0.081, r: 0.026, col: '216, 240, 255', ph: 0.4 },
          { u: 0.284, v: 0.118, r: 0.038, col: '224, 200, 255', ph: 1.9 },
          { u: 0.026, v: 0.308, r: 0.022, col: '196, 181, 253', ph: 3.1 }
        ];
        for (const no of neonOrnaments) {
          const sway = Math.sin(t * 1.18 + no.u * 4.2) * 0.0032 * smoothstep(0.0, 0.50, no.v);
          const [nx, ny] = uvToScreen(no.u + sway, no.v, vOffX, vOffY, vScale, W, H);
          const pulse = 0.68 + 0.32 * Math.sin(t * 1.9 + no.ph) + (high * 0.32 + vocal * 0.28 + audioState.hatHit * 0.40) * stereoLBoost;
          const nr = W * no.r * (0.94 + 0.14 * pulse);
          const ng = fxCtx.createRadialGradient(nx, ny, nr * 0.05, nx, ny, nr);
          const na = Math.min(0.52, 0.15 * pulse * glow * cfg.bgFg);
          ng.addColorStop(0, `rgba(${no.col}, ${na})`);
          ng.addColorStop(0.5, `rgba(${no.col}, ${na * 0.38})`);
          ng.addColorStop(1, `rgba(${no.col}, 0)`);
          fxCtx.fillStyle = ng;
          fxCtx.beginPath(); fxCtx.arc(nx, ny, nr, 0, Math.PI * 2); fxCtx.fill();
        }
      }

      // 6. Cinnamoroll Plushie Marshmallow Boop Glow
      if (propFx.plushPop > 0.01 && layerVisible.left_plush) {
        const pMesh = meshes.left_plush;
        const [px2, py2] = uvToScreen(0.255, 0.695, pMesh ? pMesh.lastOffX : bgOffX, pMesh ? pMesh.lastOffY : bgOffY, pMesh ? pMesh.lastScale : bgScale, W, H);
        const pr = W * (0.048 + (1 - propFx.plushPop) * 0.032);
        const pg = fxCtx.createRadialGradient(px2, py2, 0, px2, py2, pr);
        const pa = propFx.plushPop * 0.28 * glow;
        pg.addColorStop(0, `rgba(255, 224, 240, ${pa})`);
        pg.addColorStop(0.6, `rgba(244, 114, 182, ${pa * 0.35})`);
        pg.addColorStop(1, 'rgba(244, 114, 182, 0)');
        fxCtx.fillStyle = pg;
        fxCtx.beginPath(); fxCtx.arc(px2, py2, pr, 0, Math.PI * 2); fxCtx.fill();
      }
      fxCtx.restore();
    }

    if (!isSoloView && cfg.particles) {
      fxCtx.save();
      fxCtx.globalCompositeOperation = 'screen';
      // Diagonal circadian / verse-morphed window dust motes drifting softly from the upper-right window
      const dustSrcAtmos = effectiveAtmosTarget || liveAtmosTarget;
      const dustCol = (dustSrcAtmos && dustSrcAtmos.dustRgb) ? dustSrcAtmos.dustRgb : (cfg.nightTheme ? '196, 224, 255' : '236, 222, 255');
      const hushDamp = 1.0 - Math.min(1, (lastVerseEnv && lastVerseEnv.drumMuteMix) || 0) * 0.45;
      const pSpeed = ((dFx && dFx.particleSpeedMult) ? dFx.particleSpeedMult : 1.0) * hushDamp;
      for (const m of motes) {
        m.y -= m.vy * dt * (1 + high * 0.85) * pSpeed;
        m.x -= m.vy * dt * 0.42 * pSpeed; // Gentle diagonal drift along window light shaft
        if (m.y < -0.02) { m.y = 0.88; m.x = 0.46 + ((m.phase * 0.37) % 0.54); }
        if (m.x < -0.02) m.x = 1.01;
        const [mx, my] = uvToScreen(m.x + Math.sin(t * 0.7 + m.phase) * 0.012, m.y, bgOffX * 1.4, bgOffY * 1.4, bgScale, W, H);
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + m.phase));
        const inShaft = smoothstep(0.35, 0.92, m.x) * (1.0 - smoothstep(0.55, 0.90, m.y));
        const mr = m.r * (W / 1400) * (1.0 + inShaft * 0.45);
        fxCtx.fillStyle = `rgba(${dustCol}, ${(0.28 + inShaft * 0.24) * tw * Math.min(1.25, 0.75 + high * 0.6)})`;
        fxCtx.beginPath(); fxCtx.arc(mx, my, mr, 0, Math.PI * 2); fxCtx.fill();
      }
      // Subtle angel-dust motes rising gently from Cinnamley's neon halo
      if (layerVisible.center_halo) {
        const haloMesh = meshes.center_halo;
        const hOffX = haloMesh ? haloMesh.lastOffX : propOffX * 0.78;
        const hOffY = haloMesh ? haloMesh.lastOffY : propOffY * 0.78;
        const hSc   = haloMesh ? haloMesh.lastScale : fgScale;
        for (let k = 0; k < 4; k++) {
          const ph = (t * 0.32 + k * 0.25) % 1.0;
          const du = Math.sin(k * 2.1 + t * 1.4) * 0.055;
          const [ax, ay] = uvToScreen(rig.center.halo.x + du, rig.center.halo.y - ph * 0.075, hOffX, hOffY, hSc, W, H);
          const alpha = Math.sin(ph * Math.PI) * 0.45 * Math.min(1.2, glow);
          fxCtx.fillStyle = `rgba(224, 242, 254, ${alpha.toFixed(3)})`;
          fxCtx.beginPath(); fxCtx.arc(ax, ay, (1.4 + (k % 2) * 0.7) * (W / 1400), 0, Math.PI * 2); fxCtx.fill();
        }
      }
      for (const b of butterflies) {
        b.x += b.vx * dt * (1.0 + (pSpeed - 1.0) * 0.45);
        if (b.x > 1.04) b.x = -0.04;
        const [bx, by] = uvToScreen(b.x, b.y + Math.sin(t * 1.1 + b.phase) * 0.026, propOffX * 0.85, propOffY * 0.85, fgScale, W, H);
        const flap = 0.25 + 0.75 * Math.abs(Math.sin(t * 5.2 + b.phase));
        const s = b.size * (W / 1400);
        fxCtx.save();
        fxCtx.translate(bx, by);
        fxCtx.rotate(Math.sin(t * 0.9 + b.phase) * 0.22);
        fxCtx.fillStyle = `rgba(240, 230, 255, ${b.alpha})`;
        fxCtx.beginPath();
        fxCtx.ellipse(-s * 0.45 * flap, -s * 0.15, s * 0.65 * flap, s * 0.42, -0.35, 0, Math.PI * 2);
        fxCtx.ellipse( s * 0.45 * flap, -s * 0.15, s * 0.65 * flap, s * 0.42,  0.35, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }
      // Cozy pastel starlight sparkles blooming gently when petting or lingering with affection warmth
      const petAnchors = {
        left:   { u: 0.245, v: 0.44, rgb: '255, 192, 224', zMesh: 'left_head' },
        center: { u: 0.505, v: 0.32, rgb: '196, 236, 255', zMesh: 'center_head' },
        right:  { u: 0.735, v: 0.46, rgb: '216, 180, 254', zMesh: 'right_head' }
      };
      for (const ch of ['left', 'center', 'right']) {
        const pl = eyeLifeState[ch] ? eyeLifeState[ch].petLevel : 0;
        const aff = socialBond.affection[ch] || 0;
        const sparkLvl = Math.max(pl, aff > 0.35 ? (aff - 0.35) * 0.55 : 0);
        if (sparkLvl <= 0.12) continue;
        const pa = petAnchors[ch];
        const hm = meshes[pa.zMesh];
        const [px3, py3] = uvToScreen(pa.u, pa.v, hm ? hm.lastOffX : bgOffX, hm ? hm.lastOffY : bgOffY, hm ? hm.lastScale : bgScale, W, H);
        const count = pl > 0.14 ? 4 : 2;
        for (let i = 0; i < count; i++) {
          const ph = (t * (pl > 0.14 ? 0.72 : 0.44) + i * 0.27) % 1.0;
          const sx = px3 + Math.sin(i * 2.4 + t * 2.1) * W * 0.055;
          const sy = py3 - ph * H * 0.12;
          const sr = (2.6 + (i % 2) * 1.3) * (W / 1400) * Math.sin(ph * Math.PI);
          const sa = Math.sin(ph * Math.PI) * sparkLvl * 0.78;
          fxCtx.fillStyle = `rgba(${pa.rgb}, ${sa.toFixed(3)})`;
          fxCtx.beginPath();
          fxCtx.moveTo(sx, sy - sr * 1.7); fxCtx.lineTo(sx + sr * 0.45, sy - sr * 0.45);
          fxCtx.lineTo(sx + sr * 1.7, sy); fxCtx.lineTo(sx + sr * 0.45, sy + sr * 0.45);
          fxCtx.lineTo(sx, sy + sr * 1.7); fxCtx.lineTo(sx - sr * 0.45, sy + sr * 0.45);
          fxCtx.lineTo(sx - sr * 1.7, sy); fxCtx.lineTo(sx - sr * 0.45, sy - sr * 0.45);
          fxCtx.closePath();
          fxCtx.fill();
        }
      }
      fxCtx.restore();
    }

    // Foreground Out-of-Focus Lavender Lens Bokeh Orbs
    if (cfg.filtersMaster && cfg.fxGrain > 0.05) {
      fxCtx.save();
      fxCtx.globalCompositeOperation = 'screen';
      for (const orb of bokehOrbs) {
        orb.x += orb.vx * dt * (1 + bass * 0.9);
        if (orb.x > 1.08) orb.x = -0.08;
        if (orb.x < -0.08) orb.x = 1.08;
        const oy = orb.y + Math.sin(t * 0.65 + orb.phase) * 0.035;
        const [ox, oyy] = uvToScreen(orb.x, oy, propOffX * 1.38, propOffY * 1.38, fgScale, W, H);
        const rad = orb.r * (W / 1400) * (1 + high * 0.32);
        const a = (0.035 + high * 0.065) * cfg.fxGrain * (0.6 + 0.4 * Math.sin(t * 1.1 + orb.phase));
        const grad = fxCtx.createRadialGradient(ox, oyy, rad * 0.15, ox, oyy, rad);
        grad.addColorStop(0, `rgba(${orb.hue}, ${a * 0.7})`);
        grad.addColorStop(0.72, `rgba(${orb.hue}, ${a})`);
        grad.addColorStop(1, `rgba(${orb.hue}, 0)`);
        fxCtx.fillStyle = grad;
        fxCtx.beginPath(); fxCtx.arc(ox, oyy, rad, 0, Math.PI * 2); fxCtx.fill();
      }
      fxCtx.restore();
    }

    // Cinematic Volumetric Window Light Dust Shafts & Peripheral 1.38:1 Anamorphic Oval Bokeh Orbs
    if (cfg.filtersMaster && lastCineParams && lastCineParams.active) {
      const cineProf = lastCineParams.profile || getCinemaLookProfile(effectiveCinemaLook || cfg.cinemaLook);
      const effShaftRgb = (effectiveAtmosTarget && effectiveAtmosTarget.shaftRgb) ? effectiveAtmosTarget.shaftRgb : cineProf.shaftRgb;
      if (lastCineParams.shaftAlpha > 0.015) {
        fxCtx.save();
        fxCtx.globalCompositeOperation = 'screen';
        const sAlpha = lastCineParams.shaftAlpha * (1.0 - smoothAtmos.weatherDim * 0.38);
        const shiroLeftWin = (soloState.displayChar === 'left');
        const [wx, wy] = uvToScreen(shiroLeftWin ? 0.14 : 0.88, 0.10, bgOffX * 0.85, bgOffY * 0.85, bgScale, W, H);
        const shaftAngles = shiroLeftWin ? [0.78, 0.64, 0.50] : [2.36, 2.50, 2.64];
        const shaftWidths = [W * 0.12, W * 0.16, W * 0.10];
        const shaftLens = [W * 0.56, W * 0.64, W * 0.48];
        for (let si = 0; si < 3; si++) {
          const ang = shaftAngles[si] + Math.sin(t * 0.18 + si * 1.7) * 0.018;
          const sw = shaftWidths[si];
          const sl = shaftLens[si];
          const sx0 = wx + (si - 1) * W * 0.055;
          const sy0 = wy + si * H * 0.04;
          const ex = sx0 + Math.cos(ang) * sl;
          const ey = sy0 + Math.sin(ang) * sl;
          const nx = -Math.sin(ang);
          const ny = Math.cos(ang);
          const gShaft = fxCtx.createLinearGradient(sx0, sy0, ex, ey);
          const peakA = (0.082 + (si === 1 ? 0.028 : 0)) * sAlpha * (0.86 + 0.14 * Math.sin(t * 0.45 + si * 2.1));
          gShaft.addColorStop(0, `rgba(${effShaftRgb}, ${(peakA * 1.18).toFixed(4)})`);
          gShaft.addColorStop(0.45, `rgba(${effShaftRgb}, ${(peakA * 0.64).toFixed(4)})`);
          gShaft.addColorStop(1, `rgba(${effShaftRgb}, 0)`);
          fxCtx.fillStyle = gShaft;
          fxCtx.beginPath();
          fxCtx.moveTo(sx0 - nx * sw * 0.28, sy0 - ny * sw * 0.28);
          fxCtx.lineTo(sx0 + nx * sw * 0.28, sy0 + ny * sw * 0.28);
          fxCtx.lineTo(ex + nx * sw * 0.92, ey + ny * sw * 0.92);
          fxCtx.lineTo(ex - nx * sw * 0.92, ey - ny * sw * 0.92);
          fxCtx.closePath();
          fxCtx.fill();
        }
        // Gossamer drifting window dust motes suspended strictly inside the window light beam
        const moteCount = prefersReducedMotion ? 7 : 14;
        for (let mi = 0; mi < moteCount; mi++) {
          const phase = (t * (0.045 + (mi % 4) * 0.012) + mi * 0.137) % 1.0;
          const mu = shiroLeftWin
            ? (0.04 + phase * 0.34 + Math.sin(t * 0.55 + mi * 1.9) * 0.016)
            : (0.96 - phase * 0.34 + Math.sin(t * 0.55 + mi * 1.9) * 0.016);
          const mv = 0.08 + phase * 0.38 + Math.cos(t * 0.42 + mi * 2.3) * 0.014;
          const [mx, my] = uvToScreen(mu, mv, (bgOffX + propOffX) * 0.52, (bgOffY + propOffY) * 0.52, (bgScale + fgScale) * 0.5, W, H);
          const mr = (1.3 + (mi % 3) * 0.72) * (W / 1400);
          const ma = Math.sin(phase * Math.PI) * 0.48 * sAlpha * (0.72 + 0.28 * Math.sin(t * 1.6 + mi * 3.1));
          fxCtx.fillStyle = `rgba(${effShaftRgb}, ${ma.toFixed(3)})`;
          fxCtx.beginPath();
          fxCtx.arc(mx, my, mr, 0, Math.PI * 2);
          fxCtx.fill();
        }
        fxCtx.restore();
      }

      if (lastCineParams.bokehAlpha > 0.015) {
        const anamorphicOrbs = computeAnamorphicBokehOrbs(t, lastCineParams, {
          reducedMotion: prefersReducedMotion,
          bass,
          vocal
        });
        if (anamorphicOrbs.length) {
          fxCtx.save();
          fxCtx.globalCompositeOperation = 'screen';
          for (let bi = 0; bi < anamorphicOrbs.length; bi++) {
            const orb = anamorphicOrbs[bi];
            const [ox, oy] = uvToScreen(orb.u, orb.v, propOffX * 1.44, propOffY * 1.44, fgScale, W, H);
            const rx = Math.max(5, orb.rx * W);
            const ry = Math.max(7, orb.ry * W);
            fxCtx.save();
            fxCtx.translate(ox, oy);
            fxCtx.scale(1.0, ry / rx);
            const gBokeh = fxCtx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
            gBokeh.addColorStop(0, `rgba(${orb.rgb}, ${(orb.alpha * 0.42).toFixed(4)})`);
            gBokeh.addColorStop(0.68, `rgba(${orb.rgb}, ${(orb.alpha * 0.58).toFixed(4)})`);
            // Signature Panavision/Cooke bright outer cat-eye aperture ring
            gBokeh.addColorStop(0.88, `rgba(${orb.rgb}, ${(orb.alpha * (0.95 + orb.rim * 0.36)).toFixed(4)})`);
            gBokeh.addColorStop(1, `rgba(${orb.rgb}, 0)`);
            fxCtx.fillStyle = gBokeh;
            fxCtx.beginPath();
            fxCtx.arc(0, 0, rx, 0, Math.PI * 2);
            fxCtx.fill();
            fxCtx.restore();
          }
          fxCtx.restore();
        }
      }
    }

    // Verse-Reactive Directional Room Light Wash + Face-Safe Foreground Atmosphere Particles (Sakura / Snow / Rain-Mist / Starlight)
    const vAtmos = effectiveAtmosTarget;
    const vWeight = (vAtmos && typeof vAtmos.verseWeight === 'number') ? vAtmos.verseWeight : 0;
    const vWashAlpha = (vAtmos && typeof vAtmos.ambientWashAlpha === 'number') ? vAtmos.ambientWashAlpha : 0;
    if (vWeight > 0.04 && vWashAlpha > 0.008) {
      const washRgb = vAtmos.ambientWashRgb || '166, 158, 255';
      const rimRgb = vAtmos.rimWashRgb || washRgb;
      const glowScale = Math.max(0.55, Math.min(1.25, glow || 0.9));
      const pulseBoost = lastVerseEnv ? (1.0 + (lastVerseEnv.transitionPulse || 0) * 0.28) : 1.0;
      const washA = Math.min(0.36, vWashAlpha * glowScale * pulseBoost) * (1 - .68*aurora.mix);

      fxCtx.save();
      fxCtx.globalCompositeOperation = 'screen';

      // 1. Directional upper-right window ambient light wash spilling softly across the room
      const [winX, winY] = uvToScreen(0.86, 0.14, bgOffX * 0.6, bgOffY * 0.6, bgScale, W, H);
      const washR = Math.max(W, H) * 0.96;
      const gWinWash = fxCtx.createRadialGradient(winX, winY, washR * 0.04, winX, winY, washR);
      gWinWash.addColorStop(0, `rgba(${washRgb}, ${(washA * 1.15).toFixed(4)})`);
      gWinWash.addColorStop(0.42, `rgba(${washRgb}, ${(washA * 0.62).toFixed(4)})`);
      gWinWash.addColorStop(0.78, `rgba(${rimRgb}, ${(washA * 0.22).toFixed(4)})`);
      gWinWash.addColorStop(1, `rgba(${rimRgb}, 0)`);
      fxCtx.fillStyle = gWinWash;
      fxCtx.fillRect(0, 0, W, H);

      // 2. Soft horizon veil along the top fringe + subtle lower-left room bounce rim
      const gTopVeil = fxCtx.createLinearGradient(0, 0, 0, H * 0.52);
      gTopVeil.addColorStop(0, `rgba(${washRgb}, ${(washA * 0.68).toFixed(4)})`);
      gTopVeil.addColorStop(0.55, `rgba(${washRgb}, ${(washA * 0.20).toFixed(4)})`);
      gTopVeil.addColorStop(1, `rgba(${washRgb}, 0)`);
      fxCtx.fillStyle = gTopVeil;
      fxCtx.fillRect(0, 0, W, H * 0.52);

      const gBounce = fxCtx.createRadialGradient(W * 0.12, H * 0.88, W * 0.02, W * 0.12, H * 0.88, W * 0.54);
      gBounce.addColorStop(0, `rgba(${rimRgb}, ${(washA * 0.52).toFixed(4)})`);
      gBounce.addColorStop(0.55, `rgba(${rimRgb}, ${(washA * 0.18).toFixed(4)})`);
      gBounce.addColorStop(1, `rgba(${rimRgb}, 0)`);
      fxCtx.fillStyle = gBounce;
      fxCtx.fillRect(0, 0, W, H);

      // 3. Foreground Verse Atmosphere Particles (face-safe periphery fade, respecting cfg.particles)
      if (cfg.particles && vWeight > 0.15) {
        const style = vAtmos.fxStyle || effectiveWeatherMode || 'stars';
        const breeze = Math.sin(t * 0.42) * 0.72 + Math.sin(t * 0.91 + 1.3) * 0.28;
        const pScale = W / 1400;
        const faceSafeFade = (u, v) => {
          if (soloState.displayChar === 'center') {
            const d = Math.hypot((u - 0.695) * 1.35, (v - 0.423) * 1.55);
            return 0.24 + 0.76 * smoothstep(0.14, 0.32, d);
          }
          if (soloState.displayChar === 'right') {
            const d = Math.hypot((u - 0.64) * 1.35, (v - 0.47) * 1.55);
            return 0.24 + 0.76 * smoothstep(0.14, 0.32, d);
          }
          if (soloState.displayChar === 'left') {
            const d = Math.hypot((u - 0.64) * 1.35, (v - 0.40) * 1.55);
            return 0.24 + 0.76 * smoothstep(0.14, 0.32, d);
          }
          const dC = Math.hypot((u - 0.50) * 1.45, (v - 0.36) * 1.75);
          const dL = Math.hypot((u - 0.24) * 1.55, (v - 0.49) * 1.75);
          const dR = Math.hypot((u - 0.74) * 1.55, (v - 0.49) * 1.75);
          const minD = Math.min(dC, dL, dR);
          return 0.28 + 0.72 * smoothstep(0.08, 0.24, minD);
        };

        if (style === 'sakura') {
          fxCtx.globalCompositeOperation = 'source-over';
          const petalCount = prefersReducedMotion ? 10 : 20;
          for (let pi = 0; pi < petalCount; pi++) {
            const seed = pi * 1.6180339;
            const speed = 0.038 + (pi % 5) * 0.009;
            const phase = (t * speed + (seed % 1)) % 1.0;
            const pu = ((1.08 - phase * 0.78 - ((seed * 2.31) % 0.65)) % 1.16 + 1.16) % 1.16 - 0.08 + Math.sin(t * 0.85 + seed * 4.0) * 0.032 + breeze * 0.014;
            const pv = -0.06 + phase * 1.12;
            const [px, py] = uvToScreen(pu, pv, propOffX * 1.15, propOffY * 1.15, fgScale, W, H);
            const size = (6.2 + (pi % 4) * 2.4) * pScale;
            const rot = t * (0.65 + (pi % 3) * 0.32) + seed * 6.0;
            const flutter = 0.52 + 0.48 * Math.cos(t * 1.9 + seed * 5.0);
            const alpha = Math.sin(phase * Math.PI) * (0.48 + (pi % 3) * 0.12) * vWeight * faceSafeFade(pu, pv);
            if (alpha <= 0.02) continue;
            fxCtx.save();
            fxCtx.translate(px, py);
            fxCtx.rotate(rot);
            fxCtx.scale(1.0, flutter);
            const gPet = fxCtx.createRadialGradient(-size * 0.2, -size * 0.1, size * 0.08, 0, 0, size * 1.15);
            gPet.addColorStop(0, `rgba(255, 240, 246, ${(alpha * 0.95).toFixed(3)})`);
            gPet.addColorStop(0.55, `rgba(255, 178, 206, ${(alpha * 0.88).toFixed(3)})`);
            gPet.addColorStop(1, `rgba(244, 132, 172, ${(alpha * 0.22).toFixed(3)})`);
            fxCtx.fillStyle = gPet;
            fxCtx.beginPath();
            fxCtx.moveTo(-size, 0);
            fxCtx.bezierCurveTo(-size * 0.4, -size * 0.72, size * 0.55, -size * 0.62, size, 0);
            fxCtx.bezierCurveTo(size * 0.55, size * 0.62, -size * 0.4, size * 0.72, -size, 0);
            fxCtx.closePath();
            fxCtx.fill();
            fxCtx.restore();
          }
        } else if (style === 'snow') {
          const flakeCount = prefersReducedMotion ? 14 : 30;
          for (let fi = 0; fi < flakeCount; fi++) {
            const seed = fi * 1.3247179;
            const speed = 0.032 + (fi % 5) * 0.011;
            const phase = (t * speed + (seed % 1)) % 1.0;
            const fu = ((seed * 3.17) % 1.06) - 0.03 + Math.sin(t * 0.68 + seed * 5.2) * 0.028 + breeze * 0.012;
            const fv = -0.05 + phase * 1.10;
            const [fxp, fyp] = uvToScreen(fu, fv, propOffX * (0.7 + (fi % 3) * 0.35), propOffY * (0.7 + (fi % 3) * 0.35), fgScale, W, H);
            const fr = (2.6 + (fi % 4) * 1.65) * pScale;
            const fa = Math.sin(phase * Math.PI) * (0.46 + (fi % 3) * 0.14) * vWeight * faceSafeFade(fu, fv);
            if (fa <= 0.02) continue;
            const gFlake = fxCtx.createRadialGradient(fxp, fyp, fr * 0.08, fxp, fyp, fr * 2.2);
            gFlake.addColorStop(0, `rgba(255, 255, 255, ${(fa * 0.96).toFixed(3)})`);
            gFlake.addColorStop(0.38, `rgba(214, 242, 255, ${(fa * 0.62).toFixed(3)})`);
            gFlake.addColorStop(1, 'rgba(186, 230, 255, 0)');
            fxCtx.fillStyle = gFlake;
            fxCtx.beginPath();
            fxCtx.arc(fxp, fyp, fr * 2.2, 0, Math.PI * 2);
            fxCtx.fill();
          }
        } else if (style === 'rain') {
          const dropCount = prefersReducedMotion ? 10 : 24;
          fxCtx.lineCap = 'round';
          for (let ri = 0; ri < dropCount; ri++) {
            const seed = ri * 1.7320508;
            const speed = 0.42 + (ri % 4) * 0.14;
            const phase = (t * speed + (seed % 1)) % 1.0;
            const sideBias = (ri % 3 === 0) ? ((seed * 0.71) % 0.24) : (0.64 + ((seed * 0.83) % 0.38));
            const ru = sideBias - phase * 0.11;
            const rv = -0.06 + phase * 1.12;
            const [rx0, ry0] = uvToScreen(ru, rv, propOffX * 0.9, propOffY * 0.9, fgScale, W, H);
            const len = (24 + (ri % 4) * 12) * pScale;
            const ra = Math.sin(phase * Math.PI) * 0.28 * vWeight * faceSafeFade(ru, rv);
            if (ra <= 0.015) continue;
            fxCtx.strokeStyle = `rgba(${washRgb}, ${ra.toFixed(3)})`;
            fxCtx.lineWidth = Math.max(1.0, (1.1 + (ri % 2) * 0.5) * pScale);
            fxCtx.beginPath();
            fxCtx.moveTo(rx0, ry0);
            fxCtx.lineTo(rx0 - len * 0.24, ry0 + len);
            fxCtx.stroke();
          }
        } else {
          const starCount = prefersReducedMotion ? 8 : 14;
          for (let si = 0; si < starCount; si++) {
            const seed = si * 2.2360679;
            const su = 0.06 + ((seed * 0.63) % 0.90);
            const sv = 0.04 + ((seed * 0.41) % 0.30);
            const [sx, sy] = uvToScreen(su, sv, bgOffX * 0.9, bgOffY * 0.9, bgScale, W, H);
            const tw = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * (1.2 + (si % 3) * 0.5) + seed * 6.0), 2);
            const sr = (2.8 + (si % 3) * 1.5) * pScale;
            const sa = tw * 0.54 * vWeight;
            fxCtx.fillStyle = `rgba(${washRgb}, ${sa.toFixed(3)})`;
            fxCtx.beginPath();
            fxCtx.moveTo(sx, sy - sr * 1.8); fxCtx.lineTo(sx + sr * 0.38, sy - sr * 0.38);
            fxCtx.lineTo(sx + sr * 1.8, sy); fxCtx.lineTo(sx + sr * 0.38, sy + sr * 0.38);
            fxCtx.lineTo(sx, sy + sr * 1.8); fxCtx.lineTo(sx - sr * 0.38, sy + sr * 0.38);
            fxCtx.lineTo(sx - sr * 1.8, sy); fxCtx.lineTo(sx - sr * 0.38, sy - sr * 0.38);
            fxCtx.closePath();
            fxCtx.fill();
          }
        }
      }
      fxCtx.restore();
    }

    if (aurora.particles) {
      for (const f of aurora.flights) {
        if (f.tier === 2) paintAuroraFlight(fxCtx, f, W, H, lastCharCam);
      }
    }

    // Cinematic Hold-on-Character Aura Glow + Rising Sparkles + Anamorphic Letterbox Scope Bars
    if (holdState.progress > 0.005 && holdState.lastChar) {
      const hp = holdState.progress;
      const easedHp = hp * hp * (3 - 2 * hp);
      const meta = CHAR_META[holdState.lastChar];
      const soloFocusMap = {
        left:   { u: 0.635, v: 0.40 },
        center: { u: 0.695, v: 0.423 },
        right:  { u: 0.635, v: 0.47 }
      };
      const f = (soloState.displayChar && soloFocusMap[soloState.displayChar])
        ? { ...meta.focus, ...soloFocusMap[soloState.displayChar] }
        : meta.focus;

      fxCtx.save();
      fxCtx.globalCompositeOperation = 'screen';
      const [ax, ay] = uvToScreen(f.u, f.v, (propOffX + bgOffX) * 0.5, (propOffY + bgOffY) * 0.5, (fgScale + bgScale) * 0.5, W, H);

      // Delicate rising focus motes around the held character (zero washed-out circular glow blob on face)
      for (let i = 0; i < 8; i++) {
        const phase = (t * 0.42 + i * 0.173) % 1.0;
        const spreadX = Math.sin(i * 2.3 + t * 1.2) * W * 0.11;
        const sx = ax + spreadX;
        const sy = ay + H * 0.16 - phase * H * 0.34;
        const sr = (1.5 + (i % 3) * 0.9) * (W / 1400);
        const sa = Math.sin(phase * Math.PI) * 0.46 * easedHp;
        fxCtx.fillStyle = `rgba(${f.rgb}, ${sa.toFixed(3)})`;
        fxCtx.beginPath(); fxCtx.arc(sx, sy, sr, 0, Math.PI * 2); fxCtx.fill();
      }
      fxCtx.restore();

      // Calm Interactive Hold Pointer Micro-Sparkles (zero sci-fi reticles or blinding horizontal lens flares)
      if (holdState.active && holdSparks.length) {
        fxCtx.save();
        fxCtx.globalCompositeOperation = 'screen';
        for (let i = holdSparks.length - 1; i >= 0; i--) {
          const sp = holdSparks[i];
          sp.age += dt;
          if (sp.age >= sp.life) { holdSparks.splice(i, 1); continue; }
          const k = 1 - sp.age / sp.life;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          const r = sp.r * (0.45 + 0.55 * k) * (W / 1400);
          fxCtx.fillStyle = `rgba(${f.rgb}, ${(k * 0.72).toFixed(3)})`;
          fxCtx.beginPath(); fxCtx.arc(sp.x * W, sp.y * H, r, 0, Math.PI * 2); fxCtx.fill();
        }
        fxCtx.restore();
      }

      // Sleek anamorphic cinema letterbox bars gliding in during hold focus OR Cinema Director / Track Intro / Verse Morph / Character Switch framing
      const effCineScopeMix = Math.max(
        lastCineFx ? lastCineFx.scopeMix : 0,
        lastCineParams ? lastCineParams.scopeFloor : 0,
        lastTrackIntro ? lastTrackIntro.scopeBoost : 0,
        lastVerseEnv ? lastVerseEnv.scopeBreath : 0,
        lastSoloTrans ? lastSoloTrans.scopeBoost : 0
      );
      const holdBarH = Math.round(H * 0.064 * easedHp);
      const cineBarH = (cfg.cinemaScope && effCineScopeMix > 0.01)
        ? Math.round(H * 0.056 * effCineScopeMix)
        : 0;
      const barH = Math.max(holdBarH, cineBarH);
      if (barH > 0) {
        const lbMaxAlpha = lastCineParams ? lastCineParams.letterboxAlpha : 0.88;
        const barAlpha = Math.max(0.90 * easedHp, lbMaxAlpha * Math.min(1, effCineScopeMix));
        const rimRgb = (lastCineParams && lastCineParams.profile) ? lastCineParams.profile.rimRgb : f.rgb;
        fxCtx.save();
        fxCtx.fillStyle = `rgba(3, 4, 11, ${barAlpha.toFixed(3)})`;
        fxCtx.fillRect(0, 0, W, barH);
        fxCtx.fillRect(0, H - barH, W, barH);
        // Ultra-subtle accent hairline along the inner cinema scope border
        const lineAlpha = Math.max(0.28 * easedHp, 0.18 * Math.min(1, effCineScopeMix));
        fxCtx.fillStyle = `rgba(${easedHp > 0.2 ? f.rgb : rimRgb}, ${lineAlpha.toFixed(3)})`;
        fxCtx.fillRect(0, barH, W, Math.max(1, H * 0.0014));
        fxCtx.fillRect(0, H - barH - Math.max(1, H * 0.0014), W, Math.max(1, H * 0.0014));

        // Subtle director's frame corner brackets inside the cinema viewport during pure hold intro
        if (holdState.active) {
          const cPad = Math.round(W * 0.022);
          const cLen = Math.round(W * 0.014);
          const yTop = barH + Math.round(H * 0.022);
          const yBot = H - barH - Math.round(H * 0.022);
          fxCtx.strokeStyle = `rgba(${f.rgb}, ${(0.42 * easedHp).toFixed(3)})`;
          fxCtx.lineWidth = Math.max(1, 1.2 * (W / 1400));
          fxCtx.beginPath();
          // TL
          fxCtx.moveTo(cPad, yTop + cLen); fxCtx.lineTo(cPad, yTop); fxCtx.lineTo(cPad + cLen, yTop);
          // TR
          fxCtx.moveTo(W - cPad - cLen, yTop); fxCtx.lineTo(W - cPad, yTop); fxCtx.lineTo(W - cPad, yTop + cLen);
          // BL
          fxCtx.moveTo(cPad, yBot - cLen); fxCtx.lineTo(cPad, yBot); fxCtx.lineTo(cPad + cLen, yBot);
          // BR
          fxCtx.moveTo(W - cPad - cLen, yBot); fxCtx.lineTo(W - cPad, yBot); fxCtx.lineTo(W - cPad, yBot - cLen);
          fxCtx.stroke();
        }
        fxCtx.restore();
      }
    } else if (cfg.cinemaScope && Math.max(lastCineFx ? lastCineFx.scopeMix : 0, lastCineParams ? lastCineParams.scopeFloor : 0, lastTrackIntro ? lastTrackIntro.scopeBoost : 0, lastVerseEnv ? lastVerseEnv.scopeBreath : 0, lastSoloTrans ? lastSoloTrans.scopeBoost : 0) > 0.015) {
      // Standalone filmic 2.39:1 anamorphic scope bars when Cinema Director, Track Intro, Verse Morph, or Character Switch frames shots
      const sMix = Math.min(1, Math.max(lastCineFx ? lastCineFx.scopeMix : 0, lastCineParams ? lastCineParams.scopeFloor : 0, lastTrackIntro ? lastTrackIntro.scopeBoost : 0, lastVerseEnv ? lastVerseEnv.scopeBreath : 0, lastSoloTrans ? lastSoloTrans.scopeBoost : 0));
      const barH = Math.round(H * 0.056 * sMix);
      if (barH > 0) {
        const lbMaxAlpha = lastCineParams ? lastCineParams.letterboxAlpha : 0.88;
        const rimRgb = (lastSoloTrans && lastSoloTrans.active && lastSoloTrans.meta)
          ? lastSoloTrans.meta.rgb
          : ((lastCineParams && lastCineParams.profile) ? lastCineParams.profile.rimRgb : '196, 181, 253');
        fxCtx.save();
        fxCtx.fillStyle = `rgba(3, 4, 11, ${(lbMaxAlpha * sMix).toFixed(3)})`;
        fxCtx.fillRect(0, 0, W, barH);
        fxCtx.fillRect(0, H - barH, W, barH);
        const rimAlpha = (0.16 + (lastCineFx ? lastCineFx.cutBreath : 0) * 0.35 + (lastSoloTrans ? lastSoloTrans.scopeBoost * 0.32 : 0)) * sMix;
        fxCtx.fillStyle = `rgba(${rimRgb}, ${rimAlpha.toFixed(3)})`;
        fxCtx.fillRect(0, barH, W, Math.max(1, H * 0.0012));
        fxCtx.fillRect(0, H - barH - Math.max(1, H * 0.0012), W, Math.max(1, H * 0.0012));
        fxCtx.restore();
      }
    }

    // Cinematic Character Switch Transition Overlay (Velvet Iris-Curtain + Silk Light-Ribbon + Motif Particles + Editorial Nameplate)
    if (lastSoloTrans && (lastSoloTrans.active || lastSoloTrans.veilAlpha > 0.004 || lastSoloTrans.bannerAlpha > 0.004)) {
      const tr = lastSoloTrans;
      const meta = tr.meta || SOLO_TRANSITION_META.room;
      const rgb = meta.rgb || '196, 181, 253';
      const diag = Math.hypot(W, H);

      // 1. Soft Midnight Velvet Iris-Curtain Veil (seamless midpoint swap, zero harsh flashbang)
      if (!tr.toChar && tr.veilAlpha > .001) {
        fxCtx.save();
        fxCtx.globalCompositeOperation='source-over';
        fxCtx.globalAlpha=tr.veilAlpha;
        fxCtx.fillStyle='#090916';
        fxCtx.fillRect(0,0,W,H);
        fxCtx.restore();
      } else if (tr.veilAlpha > 0.005) {
        const cx = tr.irisU * W;
        const cy = tr.irisV * H;
        const innerR = Math.max(2, diag * 0.14 * Math.max(0.05, tr.irisOpen - 0.18));
        const outerR = Math.max(innerR + 40, diag * 0.62 * Math.max(0.28, tr.irisOpen));
        fxCtx.save();
        const gVeil = fxCtx.createRadialGradient(cx, cy, innerR * 0.35, cx, cy, outerR);
        gVeil.addColorStop(0, `rgba(9, 8, 20, ${(tr.veilAlpha * 0.72).toFixed(3)})`);
        gVeil.addColorStop(0.58, `rgba(7, 6, 17, ${(tr.veilAlpha * 0.94).toFixed(3)})`);
        gVeil.addColorStop(1, `rgba(4, 4, 12, ${Math.min(0.98, tr.veilAlpha * 1.04).toFixed(3)})`);
        fxCtx.fillStyle = gVeil;
        fxCtx.fillRect(0, 0, W, H);
        fxCtx.restore();
      }

      // 2. Soft Atmospheric Film-Wipe Sheen (restrained glass refraction, zero neon beam)
      if (tr.ribbonAlpha > 0.005) {
        const dir = tr.slideDir !== 0 ? tr.slideDir : 1;
        const sweepX = dir > 0
          ? (-0.28 + tr.ribbonProgress * 1.56) * W
          : (1.28 - tr.ribbonProgress * 1.56) * W;
        const ribW = W * 0.20;
        fxCtx.save();
        fxCtx.globalCompositeOperation = 'screen';
        fxCtx.translate(sweepX, H * 0.5);
        fxCtx.rotate(dir > 0 ? -0.18 : 0.18);
        const gRib = fxCtx.createLinearGradient(-ribW, 0, ribW, 0);
        gRib.addColorStop(0, 'rgba(255, 255, 255, 0)');
        gRib.addColorStop(0.50, `rgba(248, 250, 252, ${(tr.ribbonAlpha * 0.34).toFixed(3)})`);
        gRib.addColorStop(1, 'rgba(255, 255, 255, 0)');
        fxCtx.fillStyle = gRib;
        fxCtx.fillRect(-ribW, -H * 0.9, ribW * 2, H * 1.8);
        fxCtx.restore();
      }

      // 3. Restrained Atmospheric Drift Motes (natural dust/petal depth, zero synthetic sparkle stars)
      if (tr.particleProgress > 0.01 && tr.particleProgress < 0.99) {
        const pp = tr.particleProgress;
        const pFade = Math.sin(pp * Math.PI);
        const pCount = prefersReducedMotion ? 5 : 10;
        fxCtx.save();
        fxCtx.globalCompositeOperation = 'screen';
        for (let i = 0; i < pCount; i++) {
          const seed = (i + 1) * 1.6180339 + (soloTransState.seq || 1) * 0.37;
          const ang = (i / pCount) * Math.PI * 2 + (seed % 1) * 0.65;
          const dist = (0.10 + pp * (0.30 + (i % 4) * 0.07)) * Math.min(W, H);
          const px0 = tr.irisU * W + Math.cos(ang) * dist * 1.2 + (tr.slideDir || 0) * (1 - pp) * W * 0.05;
          const py0 = tr.irisV * H + Math.sin(ang) * dist * 0.8 - pp * H * 0.035;
          const sz = (2.2 + (i % 3) * 1.4) * (W / 1400) * (0.75 + 0.35 * pFade);
          const pa = pFade * (0.24 + (i % 3) * 0.08);
          fxCtx.fillStyle = `rgba(${rgb}, ${pa.toFixed(3)})`;
          fxCtx.beginPath();
          fxCtx.arc(px0, py0, sz, 0, Math.PI * 2);
          fxCtx.fill();
        }
        fxCtx.restore();
      }

      // 4. Clean Editorial Film-Credit Title (bottom-left safe zone, 1px horizontal hairline, natural case, zero box edges)
      if (tr.bannerAlpha > 0.01 && !activeHubId) {
        const scaleU = Math.max(0.72, Math.min(1.22, W / 1440));
        const bx = Math.round(W * 0.044);
        const by = Math.round(H * 0.848 + tr.bannerSlideY * scaleU);
        const ba = tr.bannerAlpha;
        const anchorKey = tr.toChar || 'room';
        const displayTitle = (SOLO_PORTRAIT_ANCHORS[anchorKey] && SOLO_PORTRAIT_ANCHORS[anchorKey].displayTitle) || meta.name;
        fxCtx.save();
        // Subtle 1px horizontal hairline rule above title (zero box, zero vertical stripe)
        fxCtx.shadowColor = 'rgba(4, 6, 14, 0.82)';
        fxCtx.shadowBlur = 10 * scaleU;
        fxCtx.shadowOffsetY = 1;
        fxCtx.fillStyle = `rgba(248, 250, 252, ${(ba * 0.56).toFixed(3)})`;
        fxCtx.fillRect(bx, by - Math.round(35 * scaleU), Math.round(32 * scaleU), 1);
        // Clean editorial title (natural case, crisp film-credit legibility)
        fxCtx.textBaseline = 'alphabetic';
        fxCtx.font = `800 ${Math.round(28 * scaleU)}px "Be Vietnam Pro", "Plus Jakarta Sans", sans-serif`;
        fxCtx.fillStyle = `rgba(248, 250, 252, ${(ba * 0.96).toFixed(3)})`;
        fxCtx.shadowColor = 'rgba(4, 6, 14, 0.86)';
        fxCtx.shadowBlur = 16 * scaleU;
        fxCtx.fillText(displayTitle, bx, by);
        // Natural-case quiet subtitle (zero all-caps shouting)
        fxCtx.font = `500 ${Math.round(12.5 * scaleU)}px "Plus Jakarta Sans", sans-serif`;
        fxCtx.fillStyle = `rgba(226, 232, 240, ${(ba * 0.84).toFixed(3)})`;
        fxCtx.fillText(meta.subtitle, bx, by + Math.round(18 * scaleU));
        fxCtx.restore();
      }
    }

    // Subtle Natural Cheek Warmth in Solo Mode during tactile petting/affection (organic anime blush, zero circular spotlight)
    if (isSoloView && lastSoloMicroLife && lastSoloMicroLife.cheekBlush > 0.015) {
      const ch = soloState.displayChar;
      const anchor = SOLO_PORTRAIT_ANCHORS[ch];
      const liveEyes = ch === 'right' ? soloReiFx.liveEyes : (ch === 'left' ? soloShiroFx.liveEyes : null);
      if (anchor && liveEyes && liveEyes.length === 2) {
        const blushAlpha = Math.min(0.16, lastSoloMicroLife.cheekBlush * 0.38);
        const rx = anchor.cheekScale * W * 0.52;
        const ry = anchor.cheekScale * H * 0.46;
        fxCtx.save();
        for (let i = 0; i < 2; i++) {
          const [eu, ev] = liveEyes[i];
          const [sx, sy] = uvToScreen(eu, ev + anchor.cheekOffsetY, lastCharCam.offX, lastCharCam.offY, lastCharCam.scale, W, H);
          const gBlush = fxCtx.createRadialGradient(sx, sy, 1, sx, sy, rx);
          gBlush.addColorStop(0, `rgba(${anchor.blushRgb}, ${blushAlpha.toFixed(3)})`);
          gBlush.addColorStop(0.62, `rgba(${anchor.blushRgb}, ${(blushAlpha * 0.35).toFixed(3)})`);
          gBlush.addColorStop(1, `rgba(${anchor.blushRgb}, 0)`);
          fxCtx.fillStyle = gBlush;
          fxCtx.save();
          fxCtx.translate(sx, sy);
          fxCtx.scale(1.0, ry / Math.max(1, rx));
          fxCtx.beginPath();
          fxCtx.arc(0, 0, rx, 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.restore();
        }
        fxCtx.restore();
      }
    }

    if (cfg.showMesh) drawWireframes(W, H);
    if (cfg.showBones) drawRigOverlay(W, H, fgScale);
  }

  const HANDLE_LIST = [
    { char: 'center', part: 'neck',  label: 'C-Neck',  color: '#f472b6' },
    { char: 'center', part: 'halo',  label: 'C-Halo',  color: '#38bdf8' },
    { char: 'center', part: 'earL',  label: 'C-EarL',  color: '#c084fc', hasTip: true },
    { char: 'center', part: 'earR',  label: 'C-EarR',  color: '#c084fc', hasTip: true },
    { char: 'center', part: 'hairL', label: 'C-HairL', color: '#818cf8', hasTip: true },
    { char: 'center', part: 'hairR', label: 'C-HairR', color: '#818cf8', hasTip: true },
    { char: 'left',   part: 'neck',  label: 'L-Neck',  color: '#f472b6' },
    { char: 'left',   part: 'earL',  label: 'L-EarL',  color: '#c084fc', hasTip: true },
    { char: 'left',   part: 'earR',  label: 'L-EarR',  color: '#c084fc', hasTip: true },
    { char: 'left',   part: 'tail',  label: 'L-Tail',  color: '#34d399', hasTip: true },
    { char: 'right',  part: 'neck',  label: 'R-Neck',  color: '#f472b6' },
    { char: 'right',  part: 'earL',  label: 'R-EarL',  color: '#c084fc', hasTip: true },
    { char: 'right',  part: 'earR',  label: 'R-EarR',  color: '#c084fc', hasTip: true },
    { char: 'right',  part: 'hairR', label: 'R-HairR', color: '#818cf8', hasTip: true },
    { char: 'right',  part: 'tail',  label: 'R-Tail',  color: '#34d399', hasTip: true }
  ];

  let activeHandle = null;

  function drawRigOverlay(W, H, scale) {
    fxCtx.save();
    fxCtx.lineWidth = 2;
    fxCtx.font = '600 10.5px "JetBrains Mono", monospace';
    for (const h of HANDLE_LIST) {
      const node = rig[h.char][h.part];
      const [x, y] = uvToScreen(node.x, node.y, 0, 0, scale, W, H);
      if (h.hasTip) {
        const [tx, ty] = uvToScreen(node.tx, node.ty, 0, 0, scale, W, H);
        fxCtx.strokeStyle = h.color;
        fxCtx.beginPath(); fxCtx.moveTo(x, y); fxCtx.lineTo(tx, ty); fxCtx.stroke();
        fxCtx.fillStyle = h.color;
        fxCtx.beginPath(); fxCtx.arc(tx, ty, 4, 0, Math.PI * 2); fxCtx.fill();
      }
      fxCtx.fillStyle = '#0f0b1f';
      fxCtx.strokeStyle = h.color;
      fxCtx.beginPath(); fxCtx.arc(x, y, 6, 0, Math.PI * 2); fxCtx.fill(); fxCtx.stroke();
      fxCtx.fillStyle = '#ffffff';
      fxCtx.fillText(h.label, x + 9, y + 3);
    }
    fxCtx.restore();
  }

  // =========================================================================
  // 8. MOUSE PARALLAX & INTERACTIVE BONE DRAG
  // =========================================================================
  const mouse = { tx: 0, ty: 0, x: 0, y: 0, overStage: false };

  const lastCharCam = { offX: 0, offY: 0, scale: 1.145 };

  function screenToUv(clientX, clientY) {
    const rect = fxCanvas.getBoundingClientRect();
    return [(clientX - rect.left) / rect.width, (clientY - rect.top) / rect.height];
  }

  function screenToCharUv(clientX, clientY) {
    const [su, sv] = screenToUv(clientX, clientY);
    return pointerToCharUv(su * 2 - 1, sv * 2 - 1);
  }

  function pointerToCharUv(ndcX, downY) {
    let ndcY = -downY;
    if (Math.abs(lastCamRoll) > 0.00005) {
      const c = Math.cos(-lastCamRoll);
      const s = Math.sin(-lastCamRoll);
      const pxA = ndcX * ASPECT;
      ndcX = (pxA * c - ndcY * s) / ASPECT;
      ndcY = pxA * s + ndcY * c;
    }
    const sc = Math.max(0.5, lastCharCam.scale || 1.145);
    const u = ((ndcX - lastCharCam.offX) / sc + 1) * 0.5;
    const v = (1 - (ndcY - lastCharCam.offY) / sc) * 0.5;
    return [u, v];
  }

  let pendingPress = null;
  const HOLD_ACTIVATION_MS = 240;

  function renderBadgeNameStagger(name) {
    if (!badgeName) return;
    badgeName.textContent = '';
    const chars = Array.from(String(name || ''));
    chars.forEach((ch, idx) => {
      const span = document.createElement('span');
      span.className = 'badge-char';
      span.style.setProperty('--ci', String(idx));
      span.textContent = ch === ' ' ? '\u00A0' : ch;
      badgeName.appendChild(span);
    });
  }

  function activateCharacterHold(press) {
    if (!press || press.holdActivated) return;
    // Local wing / plush gestures must not initiate the portrait zoom.
    if(press.cinPart?.startsWith('wing_')||press.cinPart==='plush')return;
    press.holdActivated = true;
    const hit = press.char;
    // Hold mode is pure cinematic showcase (Logo + Character Name ONLY, zero hub controls)
    if (activeHubId && typeof setActiveHub === 'function') setActiveHub(null);
    holdState.active = hit;
    holdState.lastChar = hit;
    holdState.introStart = performance.now() / 1000;
    holdState.startU = press.startU;
    holdState.startV = press.startV;
    holdState.petDx = 0;
    holdState.petDy = 0;
    holdSparks.length = 0;
    hoverState.active = hit;
    fxCanvas.style.cursor = 'grabbing';
    if (soloState.displayChar) return;

    // Trigger choreographed boxless Logo + Character Name intro animation
    const meta = CHAR_META[hit];
    if (meta && badgeEl) {
      const side = hit === 'right' ? 'left' : (hit === 'left' ? 'right' : 'bottom');
      badgeEl.dataset.side = side;
      badgeLogo.innerHTML = meta.svg;
      renderBadgeNameStagger(meta.name);
      badgeEl.style.setProperty('--badge-accent', meta.accent);
      badgeEl.style.setProperty('--badge-glow', meta.glow);
      badgeEl.classList.remove('intro-play');
      void badgeEl.offsetWidth;
      badgeEl.classList.add('visible', 'intro-play');
      hoverState.prevRendered = hit;
      if (focusScrim) {
        focusScrim.dataset.side = side;
        focusScrim.classList.add('open');
      }
    }

    if (hit === 'center') {
      springs.cEarL.impulse(0.26); springs.cEarR.impulse(-0.26);
      springs.cHaloY.impulse(-0.08); springs.cHaloR.impulse(0.32);
      springs.cBangs.impulse(0.018);
      triggerPropReaction('halo');
    } else if (hit === 'left') {
      springs.lEarL.impulse(0.30); springs.lEarR.impulse(-0.28);
      springs.lTail.impulse(0.45);
      springs.lBangs.impulse(0.018);
      triggerPropReaction('plush');
    } else if (hit === 'right') {
      springs.rEarL.impulse(0.28); springs.rEarR.impulse(-0.26);
      springs.rTail.impulse(0.48);
      springs.rBangs.impulse(0.018);
    }
    if (cfg.eyeLife) triggerCharBlink(hit, 0.54);
  }

  function triggerCharacterClickImpulse(hit) {
    if (hit === 'center') {
      springs.cEarL.impulse(0.14); springs.cEarR.impulse(-0.14);
      springs.cHaloY.impulse(-0.045); springs.cHaloR.impulse(0.16);
      springs.cBangs.impulse(0.010);
      triggerPropReaction('halo');
    } else if (hit === 'left') {
      springs.lEarL.impulse(0.16); springs.lEarR.impulse(-0.15);
      springs.lTail.impulse(0.22);
      springs.lBangs.impulse(0.010);
      triggerPropReaction('plush');
    } else if (hit === 'right') {
      springs.rEarL.impulse(0.16); springs.rEarR.impulse(-0.15);
      springs.rTail.impulse(0.24);
      springs.rBangs.impulse(0.010);
    }
    if (cfg.eyeLife) triggerCharBlink(hit, 0.48);
  }

  let onCharacterClickHandler = null;
  let lastSparkTime = 0;

  window.addEventListener('pointermove', (e) => {
    lastPointerMoveSec = performance.now() / 1000;
    const rect = fxCanvas.getBoundingClientRect();
    const u = (e.clientX - rect.left) / rect.width;
    const v = (e.clientY - rect.top) / rect.height;
    mouse.tx = Math.max(-1, Math.min(1, (u - 0.5) * 2));
    mouse.ty = Math.max(-1, Math.min(1, (v - 0.5) * 2));
    const overStage = (e.target === fxCanvas) && u >= 0 && u <= 1 && v >= 0 && v <= 1;
    mouse.overStage = overStage;

    if(pendingPress?.cinPart){
      const [pu,pv]=screenToCharUv(e.clientX,e.clientY);
      cinDrag(cinPoseState,pendingPress.cinPart,pu-pendingPress.startU,pv-pendingPress.startV);
    }
    if (pendingPress && !pendingPress.holdActivated) {
      const movedPx = Math.hypot(e.clientX - pendingPress.startX, e.clientY - pendingPress.startY);
      if (movedPx > 14) {
        clearTimeout(pendingPress.timer);
        activateCharacterHold(pendingPress);
      }
    }

    if (holdState.active) {
      hoverState.active = holdState.active;
      holdState.petDx = Math.max(-1, Math.min(1, (u - holdState.startU) * 4.5));
      holdState.petDy = Math.max(-1, Math.min(1, (v - holdState.startV) * 4.5));
      const now = performance.now();
      if (now - lastSparkTime > 38 && holdSparks.length < 36) {
        lastSparkTime = now;
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.014 + Math.random() * 0.026;
        holdSparks.push({
          x: u + (Math.random() - 0.5) * 0.012,
          y: v + (Math.random() - 0.5) * 0.012,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.028,
          r: 1.8 + Math.random() * 2.1,
          age: 0,
          life: 0.55 + Math.random() * 0.42
        });
      }
    } else {
      // No hover highlight on PC mouseover — only subtle pointer affordance over clickable characters, props & window
      hoverState.active = null;
      const overProp = (overStage && !activeHandle) ? hitTestForegroundProp(u, v) : null;
      const overChar = (overStage && !activeHandle && !overProp) ? hitTestCharacter(u, v) : null;
      const overWin  = (overStage && !activeHandle && !overProp && !overChar) ? resolveWindowPropTap(u, v) : null;
      pointerDofHover.prop = overProp;
      pointerDofHover.char = overChar;
      pointerDofHover.win = Boolean(overWin);
      if (!cfg.showBones) {
        fxCanvas.style.cursor = (overChar || overProp || overWin) ? 'pointer' : 'default';
      }
    }

    if (activeHandle && cfg.showBones) {
      const [bu, bv] = screenToUv(e.clientX, e.clientY);
      const node = rig[activeHandle.char][activeHandle.part];
      const dx = bu - node.x, dy = bv - node.y;
      node.x = Math.max(0.02, Math.min(0.98, bu));
      node.y = Math.max(0.02, Math.min(0.98, bv));
      if (activeHandle.hasTip) {
        node.tx = Math.max(0.01, Math.min(0.99, node.tx + dx));
        node.ty = Math.max(0.01, Math.min(0.99, node.ty + dy));
      }
    }
  });

  fxCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

  fxCanvas.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    const [u, v] = screenToUv(e.clientX, e.clientY);
    if (cfg.showBones) {
      let best = null, bestD = 0.032;
      for (const h of HANDLE_LIST) {
        const node = rig[h.char][h.part];
        const d = Math.hypot((u - node.x) * ASPECT, v - node.y);
        if (d < bestD) { bestD = d; best = h; }
      }
      if (best) { activeHandle = best; fxCanvas.style.cursor = 'grabbing'; }
      return;
    }

    const inSoloMode = Boolean(soloState.target || soloState.displayChar);
    if (!inSoloMode) {
      // Direct interactive foreground props (headphones bass thump / laptop holographic EQ sweep)
      const propHit = hitTestForegroundProp(u, v);
      if (propHit) {
        triggerPropReaction(propHit);
        return;
      }
    }

    const [cu, cv] = screenToCharUv(e.clientX, e.clientY);
    const hit = inSoloMode ? (soloState.target || soloState.displayChar) : hitTestCharacter(cu, cv);
    if (hit) {
      if (!inSoloMode && hit === 'left' && Math.hypot((cu - 0.255) * ASPECT, cv - 0.695) < 0.145) {
        triggerPropReaction('plush');
      }
      if (pendingPress) clearTimeout(pendingPress.timer);
      const press = {
        char: hit,
        startX: e.clientX,
        startY: e.clientY,
        startU: inSoloMode && hit==='center'?cu:u,
        startV: inSoloMode && hit==='center'?cv:v,
        holdActivated: false,
        timer: null
      };
      if(inSoloMode && hit==='center'){
        press.cinPart=cinPart(cu,cv);
        cinDrag(cinPoseState,press.cinPart,0,0);
      }
      press.timer = setTimeout(() => {
        if (pendingPress === press) activateCharacterHold(press);
      }, HOLD_ACTIVATION_MS);
      pendingPress = press;
      try { fxCanvas.setPointerCapture(e.pointerId); } catch (_) {}
    } else if (activeHubId) {
      setActiveHub(null);
    } else if (resolveWindowPropTap(u, v) === 'window') {
      triggerPropReaction('window');
    }
  });

  function releaseCharacterHold(e) {
    cinDrag(cinPoseState,null,0,0);
    const press = pendingPress;
    pendingPress = null;
    if (press) {
      clearTimeout(press.timer);
      const isUp = e && e.type === 'pointerup';
      const movedPx = isUp ? Math.hypot(e.clientX - press.startX, e.clientY - press.startY) : 999;
      if (!press.holdActivated && isUp && movedPx <= 14) {
        const nowMs = performance.now();
        const isDblTap = (
          soloState.lastTap.char === press.char &&
          (nowMs - soloState.lastTap.time) <= 320 &&
          Math.hypot(e.clientX - soloState.lastTap.x, e.clientY - soloState.lastTap.y) <= 32
        );
        if (isDblTap) {
          if (soloState.clickTimer) { clearTimeout(soloState.clickTimer); soloState.clickTimer = null; }
          soloState.lastTap.time = 0;
          if (soloState.target || soloState.displayChar) {
            exitSoloCharacter();
          } else if (SOLO_CHARACTER_SCENES[press.char] && SOLO_CHARACTER_SCENES[press.char].enabled) {
            enterSoloCharacter(press.char);
          }
        } else {
          soloState.lastTap = { char: press.char, time: nowMs, x: e.clientX, y: e.clientY };
          triggerCharacterClickImpulse(press.char);
          const needsDblDelay = Boolean(
            soloState.target || soloState.displayChar ||
            (SOLO_CHARACTER_SCENES[press.char] && SOLO_CHARACTER_SCENES[press.char].enabled)
          );
          if (typeof onCharacterClickHandler === 'function') {
            if (needsDblDelay) {
              if (soloState.clickTimer) clearTimeout(soloState.clickTimer);
              const tapChar = press.char;
              const tapU = press.startU, tapV = press.startV;
              soloState.clickTimer = setTimeout(() => {
                soloState.clickTimer = null;
                if (soloState.displayChar === 'center') {
                  tapCin(tapU,tapV);
                  return;
                }
                if (soloState.displayChar === 'right') {
                  const hs = hitTestSoloReiHotspot(tapU, tapV);
                  if (hs && triggerSoloReiHotspot(hs)) return;
                } else if (soloState.displayChar === 'left') {
                  const hs = hitTestSoloShiroHotspot(tapU, tapV);
                  if (hs && triggerSoloShiroHotspot(hs)) return;
                }
                onCharacterClickHandler(tapChar);
              }, 240);
            } else {
              onCharacterClickHandler(press.char);
            }
          }
        }
      }
    }
    if (holdState.active) {
      holdState.active = null;
      holdState.petDx = 0;
      holdState.petDy = 0;
      if (badgeEl) badgeEl.classList.remove('visible', 'intro-play');
      if (focusScrim && !activeHubId) focusScrim.classList.remove('open');
    }
    hoverState.active = null;
    activeHandle = null;
    fxCanvas.style.cursor = cfg.showBones ? 'crosshair' : 'default';
  }

  fxCanvas.addEventListener('pointerleave', () => {
    if (!holdState.active) hoverState.active = null;
    pointerDofHover.prop = null;
    pointerDofHover.char = null;
    pointerDofHover.win = false;
  });

  window.addEventListener('pointerup', releaseCharacterHold);
  window.addEventListener('pointercancel', releaseCharacterHold);
  window.addEventListener('blur', releaseCharacterHold);

