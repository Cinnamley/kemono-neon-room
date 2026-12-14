'use strict';
// Spectrum triggers, cinema director, film looks, cover parser & verses

  // =========================================================================
  // 24-BAND AUDIO SPECTRUM READER + 4-ZONE SCENE TRIGGER + CINEMA DIRECTOR
  // =========================================================================
  const CINEMA_SHOT_PRESETS = {
    wide:           { id: 'wide',           label: 'Toàn cảnh',      focusU: 0.50, focusV: 0.44, zoom: 0.000, roll:  0.000, dof: 0.05, scope: 0.22, driftAmp: 0.007 },
    portrait_left:  { id: 'portrait_left',  label: 'Cận Shiro',      focusU: 0.24, focusV: 0.44, zoom: 0.135, roll:  0.008, dof: 0.48, scope: 0.56, driftAmp: 0.005 },
    hero_center:    { id: 'hero_center',    label: 'Cận Cinnamley',  focusU: 0.50, focusV: 0.36, zoom: 0.145, roll: -0.004, dof: 0.52, scope: 0.62, driftAmp: 0.005 },
    portrait_right: { id: 'portrait_right', label: 'Cận Rei',        focusU: 0.76, focusV: 0.45, zoom: 0.135, roll: -0.008, dof: 0.48, scope: 0.56, driftAmp: 0.005 },
    dutch_drift:    { id: 'dutch_drift',    label: 'Góc nghiêng',    focusU: 0.51, focusV: 0.41, zoom: 0.115, roll:  0.013, dof: 0.34, scope: 0.76, driftAmp: 0.011 }
  };
  const CINEMA_SHOT_ORDER = ['wide', 'portrait_left', 'hero_center', 'portrait_right', 'dutch_drift'];

  function extractSpectrum24(freqDataArr, eq14Arr, agcScale = 1.0) {
    const bins = new Array(24).fill(0);
    const gain = Math.max(0.5, Math.min(1.6, Number(agcScale) || 1.0));
    const hasFft = freqDataArr && freqDataArr.length >= 64;
    if (hasFft) {
      const len = freqDataArr.length;
      for (let i = 0; i < 24; i++) {
        const b0 = Math.floor(Math.pow(i / 24, 1.92) * Math.min(len - 2, 260));
        const b1 = Math.max(b0 + 1, Math.floor(Math.pow((i + 1) / 24, 1.92) * Math.min(len - 1, 260)));
        let sum = 0, cnt = 0;
        for (let j = b0; j < Math.min(len, b1); j++) {
          sum += Number(freqDataArr[j]) || 0;
          cnt++;
        }
        const raw = cnt > 0 ? (sum / (cnt * 255)) : 0;
        bins[i] = Math.max(0, Math.min(1.0, Math.pow(raw, 1.06) * gain * 1.15));
      }
    } else if (eq14Arr && eq14Arr.length >= 14) {
      for (let i = 0; i < 24; i++) {
        const pos = (i / 23) * 13;
        const lo = Math.floor(pos);
        const hi = Math.min(13, lo + 1);
        const f = pos - lo;
        const v = (Number(eq14Arr[lo]) || 0) * (1 - f) + (Number(eq14Arr[hi]) || 0) * f;
        bins[i] = Math.max(0, Math.min(1.0, v));
      }
    }

    const avgRange = (a, b) => {
      let s = 0, c = 0;
      for (let i = a; i <= b; i++) { s += bins[i]; c++; }
      return c > 0 ? s / c : 0;
    };
    const sub   = avgRange(0, 4);
    const bass  = avgRange(5, 10);
    const vocal = avgRange(11, 17);
    const air   = avgRange(18, 23);

    let wSum = 0, tot = 0;
    for (let i = 0; i < 24; i++) {
      wSum += bins[i] * (i / 23);
      tot += bins[i];
    }
    const centroid = tot > 0.01 ? (wSum / tot) : 0;
    return { bins, zones: { sub, bass, vocal, air }, centroid };
  }

  function createSpectrumTriggerState() {
    return {
      bins24: new Array(24).fill(0),
      levels: { sub: 0, bass: 0, vocal: 0, air: 0 },
      base: { sub: 0, bass: 0, vocal: 0, air: 0 },
      pulses: { subDrop: 0, bassPunch: 0, vocalFocus: 0, airShimmer: 0 },
      zoneCd: { subDrop: 0, bassPunch: 0, vocalFocus: 0, airShimmer: 0 },
      cutCd: 0,
      lastTriggeredBand: null,
      triggerCount: 0,
      centroid: 0,
      stereoFlip: 1,
      subFlip: 1
    };
  }

  function stepSpectrumTriggerEngine(state, spec, audioSnap, dt, opts = {}) {
    const d = Math.max(0.001, Math.min(0.1, Number(dt) || 0.016));
    const enabled = opts.enabled !== false;
    const reducedMotion = Boolean(opts.reducedMotion);
    const sens = Math.max(0.5, Math.min(1.8, Number(opts.sensitivity ?? 1.0)));
    const zAllow = opts.zones || {};
    const allowSub   = zAllow.sub !== false;
    const allowBass  = zAllow.bass !== false;
    const allowVocal = zAllow.vocal !== false;
    const allowAir   = zAllow.air !== false;

    const z = (spec && spec.zones) ? spec.zones : { sub: 0, bass: 0, vocal: 0, air: 0 };
    const sSub   = Math.max(0, Math.min(1.0, Number(z.sub) || 0));
    const sBass  = Math.max(0, Math.min(1.0, Number(z.bass) || 0));
    const sVocal = Math.max(0, Math.min(1.0, Number(z.vocal) || 0));
    const sAir   = Math.max(0, Math.min(1.0, Number(z.air) || 0));

    if (spec && Array.isArray(spec.bins) && spec.bins.length === 24) {
      for (let i = 0; i < 24; i++) state.bins24[i] = spec.bins[i];
    }
    state.levels.sub   = sSub;
    state.levels.bass  = sBass;
    state.levels.vocal = sVocal;
    state.levels.air   = sAir;
    state.centroid     = Number(spec && spec.centroid) || 0;

    // Decay visual pulses & anti-strobe refractory timers
    const pulseDecay = Math.exp(-d * 3.8);
    state.pulses.subDrop    *= pulseDecay;
    state.pulses.bassPunch  *= pulseDecay;
    state.pulses.vocalFocus *= pulseDecay;
    state.pulses.airShimmer *= pulseDecay;
    state.zoneCd.subDrop    = Math.max(0, (state.zoneCd.subDrop || 0) - d);
    state.zoneCd.bassPunch  = Math.max(0, (state.zoneCd.bassPunch || 0) - d);
    state.zoneCd.vocalFocus = Math.max(0, (state.zoneCd.vocalFocus || 0) - d);
    state.zoneCd.airShimmer = Math.max(0, (state.zoneCd.airShimmer || 0) - d);
    state.cutCd             = Math.max(0, (state.cutCd || 0) - d);

    const thresholds = {
      subDrop:    Math.max(0.24, Math.min(0.84, 0.50 / sens)),
      bassPunch:  Math.max(0.22, Math.min(0.82, 0.45 / sens)),
      vocalFocus: Math.max(0.20, Math.min(0.78, 0.39 / sens)),
      airShimmer: Math.max(0.18, Math.min(0.76, 0.36 / sens))
    };

    const fluxSub   = sSub   - (state.base.sub   || 0);
    const fluxBass  = sBass  - (state.base.bass  || 0);
    const fluxVocal = sVocal - (state.base.vocal || 0);
    const fluxAir   = sAir   - (state.base.air   || 0);

    const baseRate = 1 - Math.exp(-d * 1.45);
    state.base.sub   += (sSub   - (state.base.sub   || 0)) * baseRate;
    state.base.bass  += (sBass  - (state.base.bass  || 0)) * baseRate;
    state.base.vocal += (sVocal - (state.base.vocal || 0)) * baseRate;
    state.base.air   += (sAir   - (state.base.air   || 0)) * baseRate;

    const energy = Math.max(0, Number(audioSnap && audioSnap.energy) || 0);
    const kick   = Math.max(0, Number(audioSnap && audioSnap.kickHit) || 0);
    const pan    = Math.max(-1, Math.min(1, Number(audioSnap && audioSnap.stereoPan) || 0));
    const playing = Boolean((audioSnap && audioSnap.playing) || energy > 0.05 || (sSub + sBass + sVocal + sAir) > 0.16);

    let triggeredBand = null;
    let recommendedShot = null;
    let transitionStyle = 'cross_glide';

    if (enabled && playing && state.cutCd <= 0) {
      const zoneLock = reducedMotion ? 4.4 : 2.6;
      const cutLock  = reducedMotion ? 4.0 : 2.2;

      const subFire   = allowSub   && state.zoneCd.subDrop    <= 0 && sSub   >= thresholds.subDrop    && (fluxSub   >= 0.070 / sens || kick >= 0.45);
      const bassFire  = allowBass  && state.zoneCd.bassPunch  <= 0 && sBass  >= thresholds.bassPunch  && (fluxBass  >= 0.062 / sens || (sBass >= thresholds.bassPunch * 1.15 && kick >= 0.25));
      const vocalFire = allowVocal && state.zoneCd.vocalFocus <= 0 && sVocal >= thresholds.vocalFocus && (fluxVocal >= 0.045 / sens || sVocal >= thresholds.vocalFocus * 1.12);
      const airFire   = allowAir   && state.zoneCd.airShimmer <= 0 && sAir   >= thresholds.airShimmer && (fluxAir   >= 0.055 / sens || sAir >= thresholds.airShimmer * 1.14);

      if (subFire) {
        triggeredBand = 'subDrop';
        state.subFlip = -(state.subFlip || 1);
        recommendedShot = state.subFlip > 0 ? 'dutch_drift' : 'hero_center';
        transitionStyle = 'whip_ease';
        state.pulses.subDrop = 1.0;
        state.zoneCd.subDrop = zoneLock;
      } else if (bassFire) {
        triggeredBand = 'bassPunch';
        if (pan < -0.14) recommendedShot = 'portrait_left';
        else if (pan > 0.14) recommendedShot = 'portrait_right';
        else {
          state.stereoFlip = -(state.stereoFlip || 1);
          recommendedShot = state.stereoFlip > 0 ? 'portrait_right' : 'portrait_left';
        }
        transitionStyle = 'cross_glide';
        state.pulses.bassPunch = 1.0;
        state.zoneCd.bassPunch = zoneLock;
      } else if (vocalFire) {
        triggeredBand = 'vocalFocus';
        recommendedShot = 'hero_center';
        transitionStyle = 'rack_focus';
        state.pulses.vocalFocus = 1.0;
        state.zoneCd.vocalFocus = zoneLock;
      } else if (airFire) {
        triggeredBand = 'airShimmer';
        recommendedShot = 'wide';
        transitionStyle = 'breath_open';
        state.pulses.airShimmer = 1.0;
        state.zoneCd.airShimmer = zoneLock;
      }

      if (triggeredBand) {
        state.cutCd = cutLock;
        state.lastTriggeredBand = triggeredBand;
        state.triggerCount = (state.triggerCount || 0) + 1;
      }
    }

    return {
      triggeredBand,
      recommendedShot,
      transitionStyle,
      thresholds,
      levels: { ...state.levels },
      pulses: { ...state.pulses },
      centroid: state.centroid,
      cutCd: state.cutCd
    };
  }

  function softClampSymmetric(val, limit, kneeRatio = 0.22) {
    const lim = Math.max(0.0001, Number(limit) || 0.0001);
    const av = Math.abs(val);
    const knee = lim * Math.max(0.05, Math.min(0.5, kneeRatio));
    const lin = lim - knee;
    if (av <= lin) return val;
    const excess = av - lin;
    const sat = lin + knee * (excess / (excess + knee));
    return val < 0 ? -sat : sat;
  }

  function softFloorZero(val, knee = 0.012) {
    const v = Number(val) || 0;
    if (v <= 0) return 0;
    const k = Math.max(0.001, Number(knee) || 0.012);
    return (v * v) / (v + k * 0.25);
  }

  function createCinemaDirectorState() {
    return {
      activeShot: 'wide',
      prevShot: 'wide',
      shotAge: 0,
      transAge: 2.0,
      transitionStyle: 'cross_glide',
      lastTriggerBand: 'none',
      curOffX: 0,
      curOffY: 0,
      curZoom: 0,
      curRoll: 0,
      velOffX: 0,
      velOffY: 0,
      velZoom: 0,
      velRoll: 0,
      curOmega: 4.6,
      curFocusU: 0.50,
      curFocusV: 0.44,
      curDof: 0.05,
      curScope: 0.22,
      dutchSign: 1
    };
  }

  function stepCinemaDirector(cine, triggerRes, dirState, audioSnap, dt, opts = {}) {
    const d = Math.max(0.001, Math.min(0.1, Number(dt) || 0.016));
    const enabled = opts.enabled !== false;
    const shotMode = String(opts.shotMode || 'auto');
    const scopeEnabled = opts.scopeEnabled !== false;
    const holdProgress = Math.max(0, Math.min(1, Number(opts.holdProgress) || 0));
    const baseScale = Math.max(1.05, Number(opts.baseScale) || 1.145);
    const reducedMotion = Boolean(opts.reducedMotion);
    const t = Number(opts.timeSec) || 0;

    cine.shotAge = (cine.shotAge || 0) + d;

    const triggerShotChange = (nextId, style, bandName) => {
      if (!CINEMA_SHOT_PRESETS[nextId] || nextId === cine.activeShot) return;
      cine.prevShot = cine.activeShot;
      cine.activeShot = nextId;
      cine.shotAge = 0;
      cine.transAge = 0;
      cine.transitionStyle = style || 'cross_glide';
      cine.lastTriggerBand = bandName || 'manual';
      if (nextId === 'dutch_drift') cine.dutchSign = -(cine.dutchSign || 1);
    };

    const isManualShot = shotMode !== 'auto' && Boolean(CINEMA_SHOT_PRESETS[shotMode]);
    if (isManualShot) {
      triggerShotChange(shotMode, 'rack_focus', 'manual');
    } else if (enabled && holdProgress < 0.25) {
      if (triggerRes && triggerRes.triggeredBand && triggerRes.recommendedShot) {
        let targetShot = triggerRes.recommendedShot;
        // If already on the same shot during a high-energy trigger, step gracefully to wide or opposite hero so the cut feels alive
        if (targetShot === cine.activeShot) {
          if (targetShot === 'hero_center') targetShot = 'wide';
          else if (targetShot === 'dutch_drift') targetShot = 'hero_center';
          else if (targetShot === 'portrait_left') targetShot = 'portrait_right';
          else if (targetShot === 'portrait_right') targetShot = 'portrait_left';
        }
        triggerShotChange(targetShot, triggerRes.transitionStyle, triggerRes.triggeredBand);
      } else if (cine.activeShot !== 'wide' && cine.shotAge > 10.5 && !(audioSnap && audioSnap.playing)) {
        triggerShotChange('wide', 'breath_open', 'settle');
      }
    } else if (!enabled && cine.activeShot !== 'wide') {
      triggerShotChange('wide', 'breath_open', 'off');
    }

    cine.transAge = Math.min(10, (cine.transAge ?? 2.0) + d);

    const preset = CINEMA_SHOT_PRESETS[cine.activeShot] || CINEMA_SHOT_PRESETS.wide;
    const yieldToHold = 1.0 - holdProgress;
    const activeFactor = (enabled || isManualShot) ? yieldToHold : 0.0;

    // Gentle Steadicam slow dolly push-in across long shot holds (keeps shots breathing organically)
    const slowPush = (reducedMotion || activeFactor <= 0.01)
      ? 0
      : Math.min(0.018, (cine.shotAge || 0) * 0.0022) * activeFactor;
    const rawZoom = ((reducedMotion ? preset.zoom * 0.45 : preset.zoom) * activeFactor) + slowPush;
    // Target margin uses target zoom; live pan clamp uses ACTUAL live curZoom so zooming out NEVER snaps/teleports!
    const targetSafeLimit = Math.max(0.015, (baseScale + rawZoom) - 1.0 - 0.025);

    // Multi-harmonic Steadicam organic breathing (irrational periods prevent mechanical loops)
    const driftX = (reducedMotion || activeFactor <= 0.01)
      ? 0
      : (Math.sin(t * 0.42) * preset.driftAmp + Math.sin(t * 0.19 + 1.4) * preset.driftAmp * 0.38) * activeFactor;
    const driftY = (reducedMotion || activeFactor <= 0.01)
      ? 0
      : (Math.cos(t * 0.31) * (preset.driftAmp * 0.55) + Math.cos(t * 0.14 + 0.9) * preset.driftAmp * 0.22) * activeFactor;
    const targetOffX = softClampSymmetric(((0.5 - preset.focusU) * 1.04 * activeFactor) + driftX, targetSafeLimit, 0.18);
    const targetOffY = softClampSymmetric(((preset.focusV - 0.5) * 1.04 * activeFactor) + driftY, targetSafeLimit, 0.18);
    const rawPresetRoll = preset.id === 'dutch_drift' ? preset.roll * (cine.dutchSign || 1) : preset.roll;
    const handRoll = (reducedMotion || activeFactor <= 0.01) ? 0 : Math.sin(t * 0.23 + 0.7) * 0.0014 * activeFactor;
    const targetDof = preset.dof * activeFactor;
    const targetScope = (scopeEnabled && (enabled || isManualShot)) ? preset.scope : 0;

    // 2nd-order critically damped cinema gimbal inertia with smooth stiffness blending & pan-leads-zoom-out choreography
    const styleOmegas = { whip_ease: 6.2, cross_glide: 4.8, rack_focus: 4.1, breath_open: 3.3 };
    const targetOmega = (styleOmegas[cine.transitionStyle] || 4.6) * (reducedMotion ? 0.62 : 1.0);
    const curOmega = (cine.curOmega || targetOmega) + (targetOmega - (cine.curOmega || targetOmega)) * (1 - Math.exp(-d * 6.5));
    cine.curOmega = curOmega;

    const prevCurZoom = cine.curZoom || 0;
    const isZoomingOut = rawZoom < prevCurZoom - 0.0015;
    // On zoom-out, pan leads smoothly back toward center ahead of the narrowing frame so margins never pinch
    const panOmega = isZoomingOut ? curOmega * 1.24 : curOmega;
    const zoomOmega = isZoomingOut ? curOmega * 0.78 : curOmega * 0.94;

    const stepGimbal = (cur, vel, target, w) => {
      const f = 1 + 2 * d * w;
      const w2 = w * w;
      const dw2 = d * w2;
      const d2w2 = d * dw2;
      const detInv = 1 / (f + d2w2);
      const nextPos = (f * cur + d * vel + d2w2 * target) * detInv;
      const nextVel = (vel + dw2 * (target - cur)) * detInv;
      return [nextPos, Math.abs(nextVel) < 1e-6 ? 0 : nextVel];
    };

    const [nz, nvz] = stepGimbal(prevCurZoom, cine.velZoom || 0, rawZoom, zoomOmega);
    if (nz <= 0) {
      cine.curZoom = 0;
      cine.velZoom = nvz > 0 ? nvz : 0;
    } else {
      cine.curZoom = nz;
      cine.velZoom = nvz;
    }

    const [nx, nvx] = stepGimbal(cine.curOffX || 0, cine.velOffX || 0, targetOffX, panOmega);
    const [ny, nvy] = stepGimbal(cine.curOffY || 0, cine.velOffY || 0, targetOffY, panOmega);

    // Live safe pan envelope follows ACTUAL current zoom (with smooth soft-knee saturation -> zero 1-frame teleport!)
    const liveSafeLimit = Math.max(0.015, (baseScale + cine.curZoom) - 1.0 - 0.020);
    const clampedX = softClampSymmetric(nx, liveSafeLimit, 0.16);
    const clampedY = softClampSymmetric(ny, liveSafeLimit, 0.16);
    cine.curOffX = Math.max(-liveSafeLimit, Math.min(liveSafeLimit, clampedX));
    cine.curOffY = Math.max(-liveSafeLimit, Math.min(liveSafeLimit, clampedY));
    // Gently bleed outward velocity if touching the soft knee so momentum never fights the frame edge
    const kneeRatioX = Math.abs(cine.curOffX) / liveSafeLimit;
    const kneeRatioY = Math.abs(cine.curOffY) / liveSafeLimit;
    cine.velOffX = (kneeRatioX > 0.84 && Math.sign(nvx) === Math.sign(cine.curOffX))
      ? nvx * Math.max(0.15, 1.0 - (kneeRatioX - 0.84) * 5.0)
      : nvx;
    cine.velOffY = (kneeRatioY > 0.84 && Math.sign(nvy) === Math.sign(cine.curOffY))
      ? nvy * Math.max(0.15, 1.0 - (kneeRatioY - 0.84) * 5.0)
      : nvy;

    // Subtle velocity-coupled gimbal banking during lateral pans (clamped safely inside [-0.015, 0.015])
    const gimbalBank = reducedMotion ? 0 : Math.max(-0.0045, Math.min(0.0045, -cine.velOffX * 0.032));
    const targetRoll = reducedMotion
      ? 0
      : Math.max(-0.015, Math.min(0.015, (rawPresetRoll * activeFactor) + handRoll + gimbalBank));
    if (reducedMotion) {
      cine.curRoll = 0;
      cine.velRoll = 0;
    } else {
      const [nr, nvr] = stepGimbal(cine.curRoll || 0, cine.velRoll || 0, targetRoll, curOmega * 0.88);
      cine.curRoll = Math.max(-0.015, Math.min(0.015, nr));
      cine.velRoll = nvr;
    }

    const dofK = 1 - Math.exp(-d * (cine.transitionStyle === 'rack_focus' ? 3.8 : 2.8));
    cine.curFocusU += (preset.focusU - (cine.curFocusU ?? 0.5)) * dofK;
    cine.curFocusV += (preset.focusV - (cine.curFocusV ?? 0.44)) * dofK;
    // Coupled cinema rack-focus breath during dolly zoom / lateral pan velocity
    const dollyRackBreath = reducedMotion
      ? 0
      : Math.min(0.10, (Math.abs(cine.velZoom || 0) * 0.55 + Math.hypot(cine.velOffX || 0, cine.velOffY || 0) * 0.14) * activeFactor);
    cine.curDof    += ((targetDof + dollyRackBreath) - (cine.curDof || 0)) * dofK;
    cine.curScope  += (targetScope - (cine.curScope || 0)) * (1 - Math.exp(-d * 3.0));

    // Soft filmic shutter-breath curve across the first 0.34s of a scene cut (zero white strobe flash)
    const cutDur = reducedMotion ? 0.48 : 0.34;
    const cutNorm = cine.transAge < cutDur ? (cine.transAge / cutDur) : 1.0;
    const cutBreath = (cutNorm < 1.0 && activeFactor > 0.05)
      ? Math.sin(cutNorm * Math.PI) * (reducedMotion ? 0.12 : 0.28) * activeFactor
      : 0;

    return {
      shot: cine.activeShot,
      shotLabel: preset.label,
      offX: cine.curOffX,
      offY: cine.curOffY,
      zoom: cine.curZoom,
      roll: cine.curRoll,
      focusU: cine.curFocusU,
      focusV: cine.curFocusV,
      dof: Math.max(0, Math.min(0.62, cine.curDof)),
      scopeMix: Math.max(0, Math.min(1.0, cine.curScope)),
      cutBreath,
      panSpeed: Math.hypot(cine.velOffX || 0, cine.velOffY || 0),
      dollySpeed: Math.abs(cine.velZoom || 0),
      gimbalBank,
      triggerBand: cine.lastTriggerBand,
      transitionStyle: cine.transitionStyle
    };
  }

  // =========================================================================
  // 5F. COZY AMBIENT SOUNDSCAPE MIXER, KEMONO PAPER-SKETCH & DROWSY NIGHT-OWL CYCLE
  // =========================================================================
  function computeSketchShaderMix(fxSketch, filtersMaster = true, isSoftwareGl = false) {
    if (!filtersMaster || isSoftwareGl) return 0;
    return Math.max(0, Math.min(1, Number(fxSketch) || 0));
  }

  function createCameraMotionBlurState() {
    return {
      initialized: false,
      prevOffX: 0,
      prevOffY: 0,
      prevScale: 1.145,
      prevRoll: 0,
      velX: 0,
      velY: 0,
      velZoom: 0,
      velRoll: 0,
      mag: 0,
      focalProtect: 0.48,
      shutterChroma: 0
    };
  }

  function stepCameraMotionBlur(state, camSnap = {}, dt = 0.016, opts = {}) {
    const d = Math.max(0.004, Math.min(0.1, Number(dt) || 0.016));
    const offX = Number(camSnap.offX) || 0;
    const offY = Number(camSnap.offY) || 0;
    const scale = Number.isFinite(Number(camSnap.scale)) ? Number(camSnap.scale) : 1.145;
    const roll = Number(camSnap.roll) || 0;
    const kickHit = Math.max(0, Math.min(1.5, Number(camSnap.kickHit) || 0));
    const dropInt = Math.max(0, Math.min(1.5, Number(camSnap.dropIntensity) || 0));
    const cutBreath = Math.max(0, Math.min(1.0, Number(camSnap.cutBreath) || 0));
    const introVelX = Math.max(-0.025, Math.min(0.025, Number(camSnap.introVelX) || 0));
    const introVelZoom = Math.max(-0.025, Math.min(0.025, Number(camSnap.introVelZoom) || 0));
    const cinemaPanSpeed = Math.max(0, Math.min(2.0, Number(camSnap.cinemaPanSpeed) || 0));
    const cinemaDof = Math.max(0, Math.min(1.0, Number(camSnap.cinemaDof) || 0));

    const enabled = opts.filtersMaster !== false;
    const strength = enabled ? Math.max(0, Math.min(2.0, Number(opts.strength ?? 0.75))) : 0;
    const reducedMotion = Boolean(opts.reducedMotion);
    const holdProgress = Math.max(0, Math.min(1, Number(opts.holdProgress) || 0));

    if (!state.initialized) {
      state.initialized = true;
      state.prevOffX = offX;
      state.prevOffY = offY;
      state.prevScale = scale;
      state.prevRoll = roll;
      state.velX = 0;
      state.velY = 0;
      state.velZoom = 0;
      state.velRoll = 0;
      state.mag = 0;
      state.focalProtect = 0.48;
      state.shutterChroma = 0;
      return { velX: 0, velY: 0, velZoom: 0, velRoll: 0, mag: 0, focalProtect: 0.48, shutterChroma: 0 };
    }

    const shutterDt = Math.max(0.008, Math.min(0.05, d));
    const fpsNorm = 0.016667 / shutterDt;
    const clampDelta = (v, lim) => Math.max(-lim, Math.min(lim, v));
    const rawDx = clampDelta((offX - state.prevOffX) * fpsNorm, 0.085);
    const rawDy = clampDelta((offY - state.prevOffY) * fpsNorm, 0.085);
    const rawDz = clampDelta((scale - state.prevScale) * fpsNorm, 0.085);
    const rawDr = clampDelta((roll - state.prevRoll) * fpsNorm, 0.045);

    state.prevOffX = offX;
    state.prevOffY = offY;
    state.prevScale = scale;
    state.prevRoll = roll;

    const rmMult = reducedMotion ? 0.30 : 1.0;
    const focusDamp = 1.0 - holdProgress * 0.45;
    const effGain = strength * rmMult * focusDamp;

    // Nonlinear whip-pan optical shutter boost: gentle drift stays crisp while fast pans/cuts streak smoothly
    const rawPanMag = Math.hypot(rawDx, rawDy) + cinemaPanSpeed * 0.012;
    const whipBoost = 1.0 + Math.min(0.55, rawPanMag * 9.0);

    let targetVx = 0, targetVy = 0, targetVz = 0, targetVr = 0;
    if (effGain > 0.001) {
      targetVx = Math.max(-0.032, Math.min(0.032, (-rawDx * 0.92 * whipBoost + introVelX) * effGain));
      targetVy = Math.max(-0.032, Math.min(0.032, (-rawDy * 0.92 * whipBoost) * effGain));
      const audioRadial = (kickHit * 0.015 + dropInt * 0.0045 + cutBreath * 0.022) * effGain;
      targetVz = Math.max(-0.036, Math.min(0.036, ((-rawDz * 1.15 + introVelZoom) * effGain) + audioRadial));
      targetVr = Math.max(-0.028, Math.min(0.028, -rawDr * 1.65 * effGain));
    }

    const smoothAxis = (cur, target) => {
      const rate = Math.abs(target) > Math.abs(cur) ? 26.0 : 10.5;
      const next = cur + (target - cur) * (1 - Math.exp(-d * rate));
      return Math.abs(next) < 1e-5 ? 0 : next;
    };

    state.velX = smoothAxis(state.velX || 0, targetVx);
    state.velY = smoothAxis(state.velY || 0, targetVy);
    state.velZoom = smoothAxis(state.velZoom || 0, targetVz);
    state.velRoll = smoothAxis(state.velRoll || 0, targetVr);

    const mag = Math.min(
      1.5,
      Math.hypot(state.velX, state.velY) * 28.0 + Math.abs(state.velZoom) * 18.0 + Math.abs(state.velRoll) * 14.0
    );
    state.mag = mag < 0.001 ? 0 : mag;
    // Keep hero faces sharp during close-ups/holds while room periphery streaks cinematically
    state.focalProtect = Math.max(0.42, Math.min(0.95, 0.46 + holdProgress * 0.42 + cinemaDof * 0.34));
    state.shutterChroma = (reducedMotion || effGain <= 0.001)
      ? 0
      : Math.max(0, Math.min(0.48, state.mag * 0.34 * Math.min(1.2, strength)));

    return {
      velX: state.velX,
      velY: state.velY,
      velZoom: state.velZoom,
      velRoll: state.velRoll,
      mag: state.mag,
      focalProtect: state.focalProtect,
      shutterChroma: state.shutterChroma
    };
  }

  const CINEMA_LOOKS = {
    anime: {
      id: 'anime',
      label: 'Anime (Shinkai)',
      shadowTint: [0.89, 0.95, 1.11],
      hiTint: [1.06, 1.005, 0.955],
      flareTint: [0.54, 0.82, 1.00],
      bokehRgb: ['186, 212, 255', '218, 188, 255', '255, 212, 232'],
      shaftRgb: '198, 214, 255',
      rimRgb: '196, 181, 253',
      sat: 1.05,
      mistBoost: 0.14,
      vibrance: 0.16
    },
    kodak: {
      id: 'kodak',
      label: 'Kodak 2383',
      shadowTint: [0.78, 0.97, 1.07],
      hiTint: [1.14, 1.02, 0.85],
      flareTint: [1.00, 0.82, 0.56],
      bokehRgb: ['255, 206, 148', '132, 214, 235', '255, 182, 148'],
      shaftRgb: '255, 222, 174',
      rimRgb: '251, 191, 134',
      sat: 1.08,
      mistBoost: 0.18,
      vibrance: 0.14
    },
    fuji: {
      id: 'fuji',
      label: 'Fujifilm Eterna',
      shadowTint: [0.89, 1.04, 1.00],
      hiTint: [1.05, 1.02, 0.935],
      flareTint: [0.70, 0.96, 0.88],
      bokehRgb: ['196, 244, 230', '252, 230, 204', '220, 214, 250'],
      shaftRgb: '218, 246, 234',
      rimRgb: '186, 230, 216',
      sat: 0.86,
      mistBoost: 0.16,
      vibrance: 0.06
    },
    noir: {
      id: 'noir',
      label: 'Moonlit Noir',
      shadowTint: [0.76, 0.85, 1.09],
      hiTint: [0.97, 1.00, 1.08],
      flareTint: [0.64, 0.80, 1.00],
      bokehRgb: ['178, 208, 248', '218, 230, 252', '158, 178, 226'],
      shaftRgb: '186, 210, 246',
      rimRgb: '165, 190, 232',
      sat: 0.42,
      mistBoost: 0.22,
      vibrance: -0.06
    },
    velvet: {
      id: 'velvet',
      label: 'Velvet Mist (Pastel)',
      shadowTint: [0.98, 0.84, 1.12],
      hiTint: [1.12, 0.98, 1.05],
      flareTint: [0.92, 0.66, 1.00],
      bokehRgb: ['234, 198, 255', '255, 206, 232', '196, 214, 255'],
      shaftRgb: '236, 208, 255',
      rimRgb: '224, 182, 252',
      sat: 0.96,
      mistBoost: 0.34,
      vibrance: 0.14
    },
    cyber: {
      id: 'cyber',
      label: 'Neon Cyber (Tokyo Rain)',
      shadowTint: [0.70, 0.98, 1.18],
      hiTint: [1.14, 0.92, 1.12],
      flareTint: [0.34, 0.94, 1.00],
      bokehRgb: ['118, 232, 255', '252, 134, 226', '168, 162, 255'],
      shaftRgb: '132, 228, 255',
      rimRgb: '125, 211, 252',
      sat: 1.18,
      mistBoost: 0.24,
      vibrance: 0.26
    },
    golden: {
      id: 'golden',
      label: 'Golden 35mm (Amber)',
      shadowTint: [0.94, 0.84, 0.98],
      hiTint: [1.18, 1.02, 0.80],
      flareTint: [1.00, 0.76, 0.44],
      bokehRgb: ['255, 212, 148', '255, 182, 164', '214, 196, 255'],
      shaftRgb: '255, 218, 164',
      rimRgb: '252, 196, 132',
      sat: 1.10,
      mistBoost: 0.28,
      vibrance: 0.20
    }
  };

  function getCinemaLookProfile(lookId = 'anime') {
    const key = typeof lookId === 'string' && Object.prototype.hasOwnProperty.call(CINEMA_LOOKS, lookId)
      ? lookId
      : 'anime';
    return CINEMA_LOOKS[key];
  }

  function computeCinematicPipelineParams(fxCinematic = 0.65, opts = {}) {
    const enabled = opts.filtersMaster !== false;
    const raw = enabled ? Math.max(0, Math.min(2.0, Number(fxCinematic) || 0)) : 0;
    const profile = getCinemaLookProfile(opts.cinemaLook);
    if (raw <= 0.005) {
      return {
        active: false,
        lookId: profile.id,
        profile,
        mix: 0,
        acesMix: 0,
        anamorphicFlare: 0,
        halation: 0,
        ovalVignette: 0,
        scopeFloor: 0,
        bokehAlpha: 0,
        shaftAlpha: 0,
        gateWeaveAmp: 0,
        edgeFringe: 0,
        rackFocus: 0,
        mistBoost: 0,
        vibrance: 0,
        letterboxAlpha: 0.88
      };
    }
    const night = Math.max(0, Math.min(1, Number(opts.nightFactor) || 0));
    const drop = Math.max(0, Math.min(1.5, Number(opts.drop) || 0));
    const vocal = Math.max(0, Math.min(1.5, Number(opts.vocal) || 0));
    const cutBreath = Math.max(0, Math.min(1, Number(opts.cutBreath) || 0));
    const holdProgress = Math.max(0, Math.min(1, Number(opts.holdProgress) || 0));
    const cinemaScope = opts.cinemaScope !== false;
    const reducedMotion = Boolean(opts.reducedMotion);

    const mix = Math.min(1.6, raw * (0.86 + night * 0.14 + cutBreath * 0.12));
    const acesMix = Math.min(0.92, mix * 0.62);
    const anamorphicFlare = Math.min(
      0.85,
      raw * (0.34 + night * 0.12 + drop * 0.14 + cutBreath * 0.12) * (1.0 - holdProgress * 0.35)
    );
    const halation = Math.min(0.55, raw * 0.24);
    const ovalVignette = Math.min(0.48, raw * 0.22);
    // Above 0.72 cinematic strength, ensure tasteful 2.39:1 widescreen scope floor even in Wide shots
    const scopeFloor = (cinemaScope && raw > 0.72)
      ? Math.min(0.84, (raw - 0.72) * 1.15)
      : 0;
    const bokehAlpha = Math.min(
      0.82,
      raw * (0.34 + night * 0.14 + drop * 0.10) * (1.0 - holdProgress * 0.32) * (reducedMotion ? 0.55 : 1.0)
    );
    const shaftAlpha = Math.min(
      0.68,
      raw * (0.28 + night * 0.08 + vocal * 0.12) * (1.0 - holdProgress * 0.25)
    );
    const gateWeaveAmp = (reducedMotion || raw < 0.45)
      ? 0
      : Math.min(0.00055, (raw - 0.45) * 0.00038);
    const edgeFringe = Math.min(0.85, raw * 0.42);
    const rackFocus = Math.min(0.75, cutBreath * (0.45 + raw * 0.35));
    const mistBoost = Math.min(0.45, (profile.mistBoost ?? 0.14) * Math.min(1.35, raw) * (1.0 - holdProgress * 0.20));
    const vibrance = Math.max(-0.18, Math.min(0.32, (profile.vibrance ?? 0.12) * Math.min(1.25, 0.55 + raw * 0.55)));
    const letterboxAlpha = Math.min(0.96, 0.86 + Math.max(0, raw - 0.65) * 0.12);

    return {
      active: true,
      lookId: profile.id,
      profile,
      mix,
      acesMix,
      anamorphicFlare,
      halation,
      ovalVignette,
      scopeFloor,
      bokehAlpha,
      shaftAlpha,
      gateWeaveAmp,
      edgeFringe,
      rackFocus,
      mistBoost,
      vibrance,
      letterboxAlpha
    };
  }

  const ANAMORPHIC_BOKEH_SEEDS = [
    // Strictly placed in peripheral foreground corridors (never covering character faces in [0.18..0.82, 0.24..0.72])
    { u: 0.06, v: 0.16, r: 0.022, speed: 0.22, phase: 0.4,  ci: 0, rim: 0.9 },
    { u: 0.13, v: 0.11, r: 0.015, speed: 0.18, phase: 1.7,  ci: 1, rim: 0.7 },
    { u: 0.05, v: 0.79, r: 0.028, speed: 0.16, phase: 2.8,  ci: 1, rim: 1.0 },
    { u: 0.14, v: 0.86, r: 0.018, speed: 0.24, phase: 4.1,  ci: 2, rim: 0.8 },
    { u: 0.88, v: 0.14, r: 0.025, speed: 0.20, phase: 0.9,  ci: 0, rim: 1.0 },
    { u: 0.94, v: 0.22, r: 0.017, speed: 0.26, phase: 2.2,  ci: 2, rim: 0.8 },
    { u: 0.79, v: 0.11, r: 0.014, speed: 0.19, phase: 3.5,  ci: 0, rim: 0.7 },
    { u: 0.93, v: 0.82, r: 0.026, speed: 0.17, phase: 5.0,  ci: 1, rim: 0.95 },
    { u: 0.84, v: 0.88, r: 0.016, speed: 0.23, phase: 1.3,  ci: 0, rim: 0.75 },
    { u: 0.50, v: 0.09, r: 0.013, speed: 0.15, phase: 4.6,  ci: 2, rim: 0.65 }
  ];

  function computeAnamorphicBokehOrbs(t = 0, cineParams = null, opts = {}) {
    if (!cineParams || !cineParams.active || !(cineParams.bokehAlpha > 0.005)) return [];
    const reduced = Boolean(opts.reducedMotion);
    const bass = Math.max(0, Math.min(1.5, Number(opts.bass) || 0));
    const vocal = Math.max(0, Math.min(1.5, Number(opts.vocal) || 0));
    const profile = cineParams.profile || getCinemaLookProfile(cineParams.lookId);
    const driftScale = reduced ? 0.28 : 1.0;
    const count = reduced ? 6 : ANAMORPHIC_BOKEH_SEEDS.length;
    const out = [];
    for (let i = 0; i < count; i++) {
      const s = ANAMORPHIC_BOKEH_SEEDS[i];
      const u = Math.max(0.02, Math.min(0.98, s.u + Math.sin(t * s.speed + s.phase) * 0.018 * driftScale));
      const v = Math.max(0.05, Math.min(0.95, s.v + Math.cos(t * (s.speed * 0.82) + s.phase * 1.3) * 0.016 * driftScale));
      const pulse = 0.76 + 0.24 * Math.sin(t * (0.75 + s.speed) + s.phase);
      const rx = s.r * (1.06 + bass * 0.20 + vocal * 0.10);
      const ry = rx * 1.38; // Authentic Panavision/Cooke vertical anamorphic oval bokeh
      const alpha = Math.min(0.46, cineParams.bokehAlpha * 0.40 * pulse * (0.88 + vocal * 0.24));
      out.push({
        u,
        v,
        rx,
        ry,
        alpha,
        rim: s.rim,
        rgb: profile.bokehRgb[s.ci % profile.bokehRgb.length]
      });
    }
    return out;
  }

  // =========================================================================
  // 5G. EMBEDDED AUDIO COVER ART PARSER (ID3v2 APIC/PIC & MP4 covr) + TRACK INTRO
  // =========================================================================
  function detectImageMagic(bytes, start, end) {
    if (!bytes || end - start < 8) return null;
    // Scan up to 16 bytes forward to skip stray null padding left by some MP3 taggers
    const scanMax = Math.min(end - 8, start + 16);
    for (let p = start; p <= scanMax; p++) {
      if (bytes[p] === 0xFF && bytes[p + 1] === 0xD8 && bytes[p + 2] === 0xFF) {
        return { mime: 'image/jpeg', format: 'jpeg', offset: p };
      }
      if (bytes[p] === 0x89 && bytes[p + 1] === 0x50 && bytes[p + 2] === 0x4E && bytes[p + 3] === 0x47) {
        return { mime: 'image/png', format: 'png', offset: p };
      }
      if (
        p + 12 <= end &&
        bytes[p] === 0x52 && bytes[p + 1] === 0x49 && bytes[p + 2] === 0x46 && bytes[p + 3] === 0x46 &&
        bytes[p + 8] === 0x57 && bytes[p + 9] === 0x45 && bytes[p + 10] === 0x42 && bytes[p + 11] === 0x50
      ) {
        return { mime: 'image/webp', format: 'webp', offset: p };
      }
    }
    return null;
  }

  function decodeId3Syncsafe(b0, b1, b2, b3) {
    return ((b0 & 0x7F) << 21) | ((b1 & 0x7F) << 14) | ((b2 & 0x7F) << 7) | (b3 & 0x7F);
  }

  function decodeUint32BE(b0, b1, b2, b3) {
    return (((b0 << 24) | (b1 << 16) | (b2 << 8) | b3) >>> 0);
  }

  function removeId3Unsync(bytes, start, end) {
    const out = [];
    for (let i = start; i < end; i++) {
      out.push(bytes[i]);
      if (bytes[i] === 0xFF && i + 1 < end && bytes[i + 1] === 0x00) {
        i++;
      }
    }
    return new Uint8Array(out);
  }

  function extractEmbeddedAudioCover(input) {
    if (!input) return null;
    const bytes = input instanceof Uint8Array
      ? input
      : (input instanceof ArrayBuffer ? new Uint8Array(input) : (ArrayBuffer.isView(input) ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength) : null));
    if (!bytes || bytes.length < 16) return null;

    // 1. ID3v2 (MP3 / FLAC-wrapped ID3)
    if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
      const major = bytes[3];
      const tagFlags = bytes[5];
      const tagSize = decodeId3Syncsafe(bytes[6], bytes[7], bytes[8], bytes[9]);
      const tagEnd = Math.min(bytes.length, 10 + tagSize);
      const tagUnsync = Boolean(tagFlags & 0x80);
      let pos = 10;

      // Skip optional extended header
      if (tagFlags & 0x40) {
        if (pos + 4 <= tagEnd) {
          const extSize = major === 4
            ? decodeId3Syncsafe(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3])
            : decodeUint32BE(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
          pos += major === 4 ? extSize : (4 + extSize);
        }
      }

      let best = null;
      const isV2 = major === 2;
      const headerLen = isV2 ? 6 : 10;

      while (pos + headerLen < tagEnd) {
        if (bytes[pos] === 0x00) break;
        const idLen = isV2 ? 3 : 4;
        let frameId = '';
        for (let i = 0; i < idLen; i++) frameId += String.fromCharCode(bytes[pos + i]);

        let frameSize = 0;
        let frameFlags1 = 0;
        if (isV2) {
          frameSize = (bytes[pos + 3] << 16) | (bytes[pos + 4] << 8) | bytes[pos + 5];
        } else {
          const rawBE = decodeUint32BE(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
          if (major === 4) {
            const syncS = decodeId3Syncsafe(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
            frameSize = (pos + 10 + syncS <= tagEnd) ? syncS : rawBE;
          } else {
            frameSize = rawBE;
          }
          frameFlags1 = bytes[pos + 9];
        }
        if (frameSize <= 0 || pos + headerLen + frameSize > bytes.length) break;

        const dataStart = pos + headerLen;
        const dataEnd = Math.min(tagEnd, dataStart + frameSize);

        if (frameId === 'APIC' || frameId === 'PIC') {
          let frameBytes = bytes;
          let p = dataStart;
          let pEnd = dataEnd;
          if (!isV2 && major === 4 && (frameFlags1 & 0x01) && p + 4 < pEnd) {
            p += 4; // Data Length Indicator
          }
          if (tagUnsync || (!isV2 && major === 4 && (frameFlags1 & 0x02))) {
            frameBytes = removeId3Unsync(bytes, p, pEnd);
            p = 0;
            pEnd = frameBytes.length;
          }

          if (p + 6 < pEnd) {
            const encoding = frameBytes[p++];
            let mime = '';
            if (isV2) {
              const fmt = String.fromCharCode(frameBytes[p], frameBytes[p + 1], frameBytes[p + 2]).toUpperCase();
              p += 3;
              mime = fmt === 'PNG' ? 'image/png' : 'image/jpeg';
            } else {
              while (p < pEnd && frameBytes[p] !== 0x00) {
                mime += String.fromCharCode(frameBytes[p++]);
              }
              p++; // skip null terminator
              mime = mime.trim().toLowerCase();
              if (mime === 'image/jpg' || mime === 'jpg' || mime === 'jpeg') mime = 'image/jpeg';
              if (mime === 'png') mime = 'image/png';
            }

            if (p < pEnd) {
              const pictureType = frameBytes[p++];
              // Skip null-terminated description (UTF-16 uses double-null aligned terminator)
              if (encoding === 1 || encoding === 2) {
                while (p + 1 < pEnd && !(frameBytes[p] === 0x00 && frameBytes[p + 1] === 0x00)) p += 2;
                p += 2;
              } else {
                while (p < pEnd && frameBytes[p] !== 0x00) p++;
                p++;
              }

              if (p < pEnd) {
                const magic = detectImageMagic(frameBytes, p, pEnd);
                if (magic) {
                  const imgSlice = frameBytes.slice(magic.offset, pEnd);
                  if (imgSlice.length >= 64) {
                    const candidate = {
                      mime: magic.mime || mime || 'image/jpeg',
                      format: magic.format,
                      pictureType,
                      size: imgSlice.length,
                      bytes: imgSlice
                    };
                    // Prefer Front Cover (0x03); otherwise keep first valid image
                    if (pictureType === 3) return candidate;
                    if (!best) best = candidate;
                  }
                }
              }
            }
          }
        }
        pos = dataStart + frameSize;
      }
      if (best) return best;
    }

    // 2. MP4 / M4A container (`covr` -> `data` atom)
    if (bytes.length > 32 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
      for (let i = 8; i + 24 < bytes.length; i++) {
        if (bytes[i] === 0x63 && bytes[i + 1] === 0x6F && bytes[i + 2] === 0x76 && bytes[i + 3] === 0x72) {
          const dataOff = i + 8;
          if (
            dataOff + 16 < bytes.length &&
            bytes[dataOff] === 0x64 && bytes[dataOff + 1] === 0x61 &&
            bytes[dataOff + 2] === 0x74 && bytes[dataOff + 3] === 0x61
          ) {
            const boxSize = decodeUint32BE(bytes[dataOff - 4], bytes[dataOff - 3], bytes[dataOff - 2], bytes[dataOff - 1]);
            const imgStart = dataOff + 12;
            const imgEnd = Math.min(bytes.length, (dataOff - 4) + boxSize);
            const magic = detectImageMagic(bytes, imgStart, imgEnd);
            if (magic && imgEnd - magic.offset >= 64) {
              const imgSlice = bytes.slice(magic.offset, imgEnd);
              return {
                mime: magic.mime,
                format: magic.format,
                pictureType: 3,
                size: imgSlice.length,
                bytes: imgSlice
              };
            }
          }
        }
      }
    }
    return null;
  }

  function createTrackIntroState() {
    return {
      active: false,
      age: 99,
      totalDur: 3.6,
      dirSign: 1,
      title: '',
      artist: '',
      eyebrow: 'Đang phát',
      coverUrl: ''
    };
  }

  function triggerTrackIntro(state, meta = {}, opts = {}) {
    const reduced = Boolean(opts.reducedMotion);
    state.active = true;
    state.age = 0;
    state.totalDur = reduced ? 2.85 : 3.65;
    state.dirSign = -(state.dirSign || 1);
    state.title = String(meta.title || 'Unknown Track').trim() || 'Unknown Track';
    state.artist = String(meta.artist || '').trim();
    state.eyebrow = String(meta.eyebrow || 'Đang phát').trim();
    if (typeof meta.coverUrl === 'string' && meta.coverUrl) {
      state.coverUrl = meta.coverUrl;
    }
    return state;
  }

  function stepTrackIntro(state, dt = 0.016, opts = {}) {
    const d = Math.max(0.001, Math.min(0.1, Number(dt) || 0.016));
    const reduced = Boolean(opts.reducedMotion);
    const holdProgress = Math.max(0, Math.min(1, Number(opts.holdProgress) || 0));

    if (!state || !state.active) {
      return {
        active: false,
        phase: 'idle',
        cardAlpha: 0,
        slideX: -18,
        shimmer: 0,
        camZoomOffset: 0,
        camPanX: 0,
        camRoll: 0,
        blurVelX: 0,
        blurVelZoom: 0,
        scopeBoost: 0
      };
    }

    state.age = (state.age || 0) + d;
    const total = Math.max(1.5, Number(state.totalDur) || 3.65);
    const enterDur = reduced ? 0.36 : 0.48;
    const exitDur = reduced ? 0.55 : 0.78;
    const holdEnd = Math.max(enterDur + 0.4, total - exitDur);

    if (state.age >= total) {
      state.active = false;
      return {
        active: false,
        phase: 'idle',
        cardAlpha: 0,
        slideX: -18,
        shimmer: 1,
        camZoomOffset: 0,
        camPanX: 0,
        camRoll: 0,
        blurVelX: 0,
        blurVelZoom: 0,
        scopeBoost: 0
      };
    }

    let phase = 'hold';
    let cardAlpha = 1.0;
    let slideX = 0;
    if (state.age < enterDur) {
      phase = 'in';
      const u = state.age / enterDur;
      const easeOut = 1 - Math.pow(1 - u, 3);
      cardAlpha = easeOut;
      slideX = reduced ? 0 : -22 * (1 - easeOut);
    } else if (state.age > holdEnd) {
      phase = 'out';
      const u = (state.age - holdEnd) / exitDur;
      const easeInOut = u * u * (3 - 2 * u);
      cardAlpha = 1 - easeInOut;
      slideX = reduced ? 0 : -10 * easeInOut;
    }

    // Yield gracefully if user holds on a character to inspect them
    const holdYield = Math.max(0, 1 - holdProgress * 1.4);
    cardAlpha = Math.max(0, Math.min(1, cardAlpha * holdYield));

    // Shimmer hairline sweeps smoothly across the card during enter + hold
    const shimmer = Math.max(0, Math.min(1, state.age / Math.max(0.6, holdEnd)));

    // Coordinated cinematic camera dolly-in reveal + subtle directional shutter sweep over first 1.25s
    const camDur = reduced ? 0.75 : 1.35;
    const cu = Math.min(1, state.age / camDur);
    const camEase = Math.pow(1 - cu, 2.6);
    const sign = state.dirSign || 1;
    const camZoomOffset = (reduced ? -0.010 : -0.044) * camEase * holdYield;
    const camPanX = reduced ? 0 : (0.024 * sign * camEase * holdYield);
    const camRoll = reduced ? 0 : (0.0055 * sign * camEase * holdYield);

    // Directional optical shutter sweep peaks around 0.14s and clears cleanly by 0.62s
    const blurDur = 0.62;
    let blurVelX = 0;
    let blurVelZoom = 0;
    if (!reduced && state.age < blurDur) {
      const bu = state.age / blurDur;
      const env = Math.sin(bu * Math.PI) * Math.pow(1 - bu, 0.65) * holdYield;
      blurVelX = 0.016 * sign * env;
      blurVelZoom = 0.015 * env;
    }

    // Gentle 2.39:1 cinema letterbox glide emphasis during intro card visibility
    const scopeBoost = Math.max(0, Math.min(0.62, cardAlpha * 0.56));

    return {
      active: true,
      phase,
      cardAlpha,
      slideX,
      shimmer,
      camZoomOffset,
      camPanX,
      camRoll,
      blurVelX,
      blurVelZoom,
      scopeBoost
    };
  }

  // Verse-Reactive Environment Morphing Engine (6 curated low-stimulation Kemono atmospheric realms)
  const VERSE_ENVIRONMENTS = [
    {
      id: 'starlight_clear',
      shortLabel: 'Sao Đêm',
      label: 'Đêm Sao Băng',
      timePhase: 'night',
      hour: 23.2,
      weatherMode: 'clear',
      weatherIntensity: 0.95,
      cinemaLook: 'anime',
      nightFactor: 0.94,
      starVisibility: 0.96,
      skyTint: [0.80, 0.84, 1.10],
      rayTint: [0.62, 0.54, 1.02],
      shadowTint: [0.78, 0.78, 1.06],
      hiTint: [1.00, 0.96, 1.08],
      windowGlowRgb: '166, 158, 255',
      dustRgb: '214, 198, 255',
      shaftRgb: '186, 174, 255',
      bokehRgb: '196, 181, 253',
      ambientWashRgb: '148, 138, 255',
      ambientWashAlpha: 0.13,
      rimWashRgb: '124, 108, 246',
      fxStyle: 'stars'
    },
    {
      id: 'sunset_sakura',
      shortLabel: 'Hoàng Hôn',
      label: 'Hoàng Hôn Sakura',
      timePhase: 'dusk',
      hour: 17.85,
      weatherMode: 'sakura',
      weatherIntensity: 1.24,
      cinemaLook: 'kodak',
      nightFactor: 0.04,
      starVisibility: 0.18,
      skyTint: [1.12, 0.72, 0.62],
      rayTint: [1.10, 0.66, 0.48],
      shadowTint: [1.04, 0.76, 0.82],
      hiTint: [1.12, 0.86, 0.70],
      windowGlowRgb: '255, 162, 118',
      dustRgb: '255, 206, 224',
      shaftRgb: '255, 168, 122',
      bokehRgb: '255, 174, 204',
      ambientWashRgb: '255, 146, 98',
      ambientWashAlpha: 0.28,
      rimWashRgb: '255, 122, 156',
      fxStyle: 'sakura'
    },
    {
      id: 'midnight_rain',
      shortLabel: 'Mưa Đêm',
      label: 'Mưa Đêm Phố',
      timePhase: 'night',
      hour: 23.6,
      weatherMode: 'rain',
      weatherIntensity: 1.18,
      cinemaLook: 'anime',
      nightFactor: 0.88,
      starVisibility: 0.12,
      skyTint: [0.64, 0.84, 1.10],
      rayTint: [0.38, 0.74, 1.08],
      shadowTint: [0.64, 0.78, 1.08],
      hiTint: [0.90, 1.02, 1.10],
      windowGlowRgb: '98, 186, 255',
      dustRgb: '170, 224, 255',
      shaftRgb: '116, 198, 255',
      bokehRgb: '96, 196, 255',
      ambientWashRgb: '64, 164, 255',
      ambientWashAlpha: 0.22,
      rimWashRgb: '52, 124, 232',
      fxStyle: 'rain'
    },
    {
      id: 'winter_moon',
      shortLabel: 'Tuyết Trăng',
      label: 'Tuyết Trăng Bạc',
      timePhase: 'night',
      hour: 22.8,
      weatherMode: 'snow',
      weatherIntensity: 1.24,
      cinemaLook: 'noir',
      nightFactor: 0.56,
      starVisibility: 0.72,
      skyTint: [0.80, 0.96, 1.12],
      rayTint: [0.74, 0.96, 1.12],
      shadowTint: [0.74, 0.88, 1.08],
      hiTint: [1.04, 1.10, 1.12],
      windowGlowRgb: '198, 236, 255',
      dustRgb: '226, 246, 255',
      shaftRgb: '204, 240, 255',
      bokehRgb: '186, 234, 255',
      ambientWashRgb: '176, 232, 255',
      ambientWashAlpha: 0.26,
      rimWashRgb: '142, 210, 255',
      fxStyle: 'snow'
    },
    {
      id: 'pastel_dawn',
      shortLabel: 'Bình Minh',
      label: 'Bình Minh Mơ',
      timePhase: 'dawn',
      hour: 6.35,
      weatherMode: 'sakura',
      weatherIntensity: 1.04,
      cinemaLook: 'fuji',
      nightFactor: 0.02,
      starVisibility: 0.08,
      skyTint: [1.12, 0.88, 0.84],
      rayTint: [1.10, 0.82, 0.72],
      shadowTint: [0.98, 0.86, 0.96],
      hiTint: [1.10, 0.98, 0.88],
      windowGlowRgb: '255, 204, 174',
      dustRgb: '255, 228, 214',
      shaftRgb: '255, 208, 178',
      bokehRgb: '255, 196, 182',
      ambientWashRgb: '255, 194, 158',
      ambientWashAlpha: 0.26,
      rimWashRgb: '248, 166, 206',
      fxStyle: 'sakura'
    },
    {
      id: 'neon_storm',
      shortLabel: 'Bão Neon',
      label: 'Bão Đêm Neon',
      timePhase: 'night',
      hour: 1.2,
      weatherMode: 'rain',
      weatherIntensity: 1.35,
      cinemaLook: 'anime',
      nightFactor: 0.96,
      starVisibility: 0.06,
      skyTint: [0.68, 0.68, 1.12],
      rayTint: [0.78, 0.52, 1.12],
      shadowTint: [0.66, 0.62, 1.12],
      hiTint: [1.04, 0.86, 1.12],
      windowGlowRgb: '164, 134, 255',
      dustRgb: '196, 184, 255',
      shaftRgb: '174, 132, 255',
      bokehRgb: '178, 132, 255',
      ambientWashRgb: '154, 96, 255',
      ambientWashAlpha: 0.24,
      rimWashRgb: '74, 196, 255',
      fxStyle: 'rain'
    }
  ];

  function createVerseEnvironmentState() {
    return {
      activeIdx: 0,
      verseNumber: 1,
      dwellSec: 0,
      playingSec: 0,
      linesInVerse: 0,
      lastLineKey: '',
      lastStructKey: '',
      activeSectionLabel: '',
      activeSectionType: '',
      sawStanzaGap: false,
      lastSection: 'calm',
      transitionAge: 9.0,
      overrideWeight: 0,
      drumMuteMix: 0,
      manualOverride: false,
      manualHoldSec: 0,
      lastReason: 'init'
    };
  }

  function resetVerseEnvironmentState(state, trackSeed = 0, activateNow = false) {
    if (!state) return VERSE_ENVIRONMENTS[0];
    const len = VERSE_ENVIRONMENTS.length;
    const idx = ((Math.floor(Number(trackSeed) || 0) % len) + len) % len;
    state.activeIdx = idx;
    state.verseNumber = 1;
    state.dwellSec = 0;
    state.playingSec = 0;
    state.linesInVerse = 0;
    state.lastLineKey = '';
    state.lastStructKey = '';
    state.activeSectionLabel = '';
    state.activeSectionType = '';
    state.sawStanzaGap = false;
    state.lastSection = 'calm';
    state.drumMuteMix = 0;
    state.manualOverride = Boolean(activateNow);
    state.manualHoldSec = activateNow ? 12.0 : 0;
    state.transitionAge = activateNow ? 0 : 9.0;
    state.lastReason = activateNow ? 'track_reset' : 'init';
    return VERSE_ENVIRONMENTS[idx];
  }

  function cycleVerseEnvironment(state, step = 1, targetIdx = null) {
    if (!state) return VERSE_ENVIRONMENTS[0];
    const len = VERSE_ENVIRONMENTS.length;
    const nextIdx = (typeof targetIdx === 'number' && Number.isFinite(targetIdx))
      ? (((Math.floor(targetIdx) % len) + len) % len)
      : (((state.activeIdx + (Math.trunc(Number(step) || 1))) % len) + len) % len;
    state.activeIdx = nextIdx;
    state.verseNumber = Math.max(1, (state.verseNumber || 1) + 1);
    state.dwellSec = 0;
    state.linesInVerse = 0;
    state.sawStanzaGap = false;
    state.transitionAge = 0;
    state.manualOverride = true;
    state.manualHoldSec = 22.0;
    state.lastReason = 'manual';
    return VERSE_ENVIRONMENTS[nextIdx];
  }

  function stepVerseEnvironmentDirector(state, ctx = {}, dt = 0.016, opts = {}) {
    const d = Math.max(0.001, Math.min(0.1, Number(dt) || 0.016));
    const enabled = opts.enabled !== false;
    const reduced = Boolean(opts.reducedMotion);
    const len = VERSE_ENVIRONMENTS.length;
    if (!state) {
      return {
        active: false,
        changed: false,
        reason: 'none',
        env: VERSE_ENVIRONMENTS[0],
        verseNumber: 1,
        sectionLabel: '',
        sectionType: '',
        drumMuteMix: 0,
        overrideWeight: 0,
        transitionPulse: 0,
        camZoomDrift: 0,
        scopeBreath: 0
      };
    }

    state.transitionAge = Math.min(10.0, (state.transitionAge ?? 9.0) + d);
    const curEnv = VERSE_ENVIRONMENTS[((state.activeIdx || 0) % len + len) % len];

    if (!enabled) {
      state.overrideWeight += (0 - (state.overrideWeight || 0)) * (1 - Math.exp(-d * 3.5));
      state.drumMuteMix = (state.drumMuteMix || 0) * Math.exp(-d * 5.0);
      if (state.overrideWeight < 0.004) state.overrideWeight = 0;
      return {
        active: false,
        changed: false,
        reason: 'disabled',
        env: curEnv,
        verseNumber: state.verseNumber || 1,
        sectionLabel: '',
        sectionType: '',
        drumMuteMix: state.drumMuteMix,
        overrideWeight: state.overrideWeight,
        transitionPulse: 0,
        camZoomDrift: 0,
        scopeBreath: 0
      };
    }

    const playing = Boolean(ctx.playing);
    const section = String(ctx.section || 'calm');
    const lyricGapSec = Math.max(0, Number(ctx.lyricGapSec) || 0);
    const hasLyric = Boolean(ctx.hasLyric);
    const lineKey = String(ctx.lineKey || '');
    const hasLyricsLoaded = Boolean(ctx.hasLyricsLoaded);
    const barBeat = Number(ctx.barBeat) || 0;
    const structSnap = (ctx.structure && ctx.structure.active && ctx.structure.section) ? ctx.structure : null;

    let changed = false;
    let reason = state.lastReason || 'hold';

    const advanceTo = (idx, why, explicitVerseNum = null) => {
      const target = ((idx % len) + len) % len;
      state.activeIdx = (explicitVerseNum !== null && target === state.activeIdx && why.startsWith('struct_'))
        ? target
        : (target === state.activeIdx ? (target + 1) % len : target);
      state.verseNumber = (typeof explicitVerseNum === 'number' && explicitVerseNum >= 1)
        ? explicitVerseNum
        : ((state.verseNumber || 1) + 1);
      state.dwellSec = 0;
      state.linesInVerse = 0;
      state.sawStanzaGap = false;
      state.transitionAge = 0;
      state.manualOverride = false;
      state.lastReason = why;
      changed = true;
      reason = why;
    };

    if (playing) {
      state.dwellSec = (state.dwellSec || 0) + d;
      state.playingSec = (state.playingSec || 0) + d;
      if (state.manualHoldSec > 0) {
        state.manualHoldSec = Math.max(0, state.manualHoldSec - d);
      }

      if (structSnap) {
        const sKey = structSnap.sectionKey;
        state.activeSectionLabel = structSnap.label || '';
        state.activeSectionType = structSnap.section.type || '';
        if (sKey && sKey !== state.lastStructKey) {
          state.lastStructKey = sKey;
          if (state.manualHoldSec <= 0) {
            const nextEnvIdx = (typeof structSnap.envIdx === 'number') ? structSnap.envIdx : (state.activeIdx + 1);
            const vNum = structSnap.verseNumber > 0 ? structSnap.verseNumber : (state.verseNumber || 1);
            advanceTo(nextEnvIdx, `struct_${structSnap.section.type}`, vNum);
          }
        }
      } else {
        state.activeSectionLabel = '';
        state.activeSectionType = '';
        if (hasLyricsLoaded) {
          if (!hasLyric && lyricGapSec >= 2.2) {
            state.sawStanzaGap = true;
          }
          if (hasLyric && lineKey && lineKey !== state.lastLineKey) {
            state.lastLineKey = lineKey;
            state.linesInVerse = (state.linesInVerse || 0) + 1;
            if (state.sawStanzaGap && state.dwellSec >= 12.0 && state.manualHoldSec <= 0) {
              advanceTo(state.activeIdx + 1, 'verse_stanza');
            } else if (state.linesInVerse >= 8 && state.dwellSec >= 18.0 && state.manualHoldSec <= 0) {
              advanceTo(state.activeIdx + 1, 'verse_phrase');
            }
            state.sawStanzaGap = false;
          }
        }

        if (!changed && state.dwellSec >= 14.0 && state.manualHoldSec <= 0) {
          const prevSec = state.lastSection || 'calm';
          if (section === 'drop_show' && (prevSec === 'calm' || prevSec === 'build')) {
            const dropIdx = state.activeIdx === 5 ? 0 : 5;
            advanceTo(dropIdx, 'section_drop');
          } else if (section === 'calm' && (prevSec === 'drop_show' || prevSec === 'peak')) {
            const lyricalPool = [1, 3, 4, 2];
            const nextCalm = lyricalPool[(state.verseNumber || 1) % lyricalPool.length];
            advanceTo(nextCalm, 'section_verse');
          }
        }

        if (!changed && !hasLyricsLoaded && state.dwellSec >= 24.0 && state.manualHoldSec <= 0 && (barBeat === 0 || state.dwellSec >= 26.0)) {
          advanceTo(state.activeIdx + 1, 'instrumental_cycle');
        }
      }

      state.lastSection = section;
    }

    const drumTarget = (playing && structSnap && structSnap.isDrumMute) ? 1.0 : 0.0;
    state.drumMuteMix = (state.drumMuteMix || 0) + (drumTarget - (state.drumMuteMix || 0)) * (1 - Math.exp(-d * 4.5));
    if (state.drumMuteMix < 0.004) state.drumMuteMix = 0;

    const shouldOverride = playing || Boolean(state.manualOverride) || (state.verseNumber || 1) > 1;
    const targetW = shouldOverride ? 1.0 : 0.0;
    const wRate = shouldOverride ? 2.4 : 1.8;
    state.overrideWeight = (state.overrideWeight || 0) + (targetW - (state.overrideWeight || 0)) * (1 - Math.exp(-d * wRate));
    if (Math.abs(state.overrideWeight - targetW) < 0.004) state.overrideWeight = targetW;

    const transDur = reduced ? 0.75 : 1.45;
    let transitionPulse = 0;
    if (state.transitionAge < transDur) {
      const u = Math.max(0, Math.min(1, state.transitionAge / transDur));
      transitionPulse = Math.sin(u * Math.PI) * (1 - u * 0.25);
    }

    const env = VERSE_ENVIRONMENTS[((state.activeIdx || 0) % len + len) % len];
    const hushZoom = reduced ? 0 : (0.015 * state.drumMuteMix);
    return {
      active: shouldOverride,
      changed,
      reason,
      env,
      verseNumber: state.verseNumber || 1,
      sectionLabel: state.activeSectionLabel || '',
      sectionType: state.activeSectionType || '',
      drumMuteMix: state.drumMuteMix,
      overrideWeight: Math.max(0, Math.min(1, state.overrideWeight)),
      transitionPulse,
      camZoomDrift: (reduced ? 0 : (-0.018 * transitionPulse)) + hushZoom,
      scopeBreath: Math.min(0.45, Math.max(transitionPulse * 0.36, state.drumMuteMix * 0.38))
    };
  }

  // Offline Audio Structure Pre-Scanner (Pure JS DSP — ~0 KB footprint, runs once on load, 0% runtime CPU)
  const STRUCTURE_SECTION_META = {
    intro:     { label: 'Intro',     color: '#94a3b8' },
    verse:     { label: 'Verse',     color: '#a78bfa' },
    sub_verse: { label: 'Sub-verse', color: '#f9a8d4' },
    im_drum:   { label: 'Im Drum',   color: '#38bdf8' },
    build:     { label: 'Build',     color: '#fbbf24' },
    drop:      { label: 'Drop',      color: '#f472b6' },
    outro:     { label: 'Outro',     color: '#64748b' }
  };

  function _percentileSorted(sorted, q) {
    if (!sorted || !sorted.length) return 0;
    const idx = Math.max(0, Math.min(sorted.length - 1, Math.floor(q * (sorted.length - 1))));
    return sorted[idx];
  }

  function extractAudioBandEnvelopesFromPcm(samples, sampleRate, opts = {}) {
    const sr = Math.max(4000, Number(sampleRate) || 44100);
    const frameSec = Math.max(0.08, Math.min(0.5, Number(opts.frameSec) || 0.20));
    const n = samples ? samples.length : 0;
    if (!n) {
      return {
        frameSec,
        duration: 0,
        frames: [],
        stats: { rmsP25: 0, rmsP50: 0, rmsP75: 0, rmsP90: 0, lowP50: 0, lowP80: 0, drumP50: 0, drumP80: 0, midP50: 0 }
      };
    }

    // Decimate stride so effective analysis rate stays ~8-11 kHz (ultra-fast < 40ms for a 3-min track)
    const stride = Math.max(1, Math.round(sr / 8000));
    const effSr = sr / stride;
    const hopSamples = Math.max(64, Math.round(frameSec * sr));
    const lpLowA = 1 - Math.exp((-2 * Math.PI * 155) / effSr);
    const lpMidA = 1 - Math.exp((-2 * Math.PI * 2400) / effSr);

    let lpLow = 0;
    let lpMid = 0;
    let prevLowE = 0;
    let prevHighE = 0;
    const frames = [];

    for (let start = 0; start < n; start += hopSamples) {
      const end = Math.min(n, start + hopSamples);
      let sumSq = 0;
      let sumLowSq = 0;
      let sumMidSq = 0;
      let sumHighSq = 0;
      let count = 0;
      // Track 4 micro-slices per 0.2s frame to capture crisp percussive kick/snare transients
      const subSlices = [0, 0, 0, 0];
      const sliceLen = Math.max(1, (end - start) / 4);

      for (let i = start; i < end; i += stride) {
        const x = samples[i];
        lpLow += (x - lpLow) * lpLowA;
        lpMid += (x - lpMid) * lpMidA;
        const mid = lpMid - lpLow;
        const high = x - lpMid;
        const x2 = x * x;
        const l2 = lpLow * lpLow;
        const h2 = high * high;
        sumSq += x2;
        sumLowSq += l2;
        sumMidSq += mid * mid;
        sumHighSq += h2;
        const sIdx = Math.min(3, Math.floor((i - start) / sliceLen));
        subSlices[sIdx] += l2 + h2 * 1.4;
        count++;
      }

      if (count <= 0) continue;
      const rms = Math.sqrt(sumSq / count);
      const low = Math.sqrt(sumLowSq / count);
      const mid = Math.sqrt(sumMidSq / count);
      const high = Math.sqrt(sumHighSq / count);

      const sliceAvg = (subSlices[0] + subSlices[1] + subSlices[2] + subSlices[3]) / 4;
      const sliceMax = Math.max(subSlices[0], subSlices[1], subSlices[2], subSlices[3]);
      const crest = sliceAvg > 1e-8 ? Math.min(3.0, Math.sqrt(sliceMax / sliceAvg) - 1.0) : 0;
      const lowFlux = Math.max(0, low - prevLowE);
      const highFlux = Math.max(0, high - prevHighE);
      const drum = low * 0.45 + high * 0.20 + lowFlux * 1.25 + highFlux * 0.95 + crest * (low + high) * 0.42;
      prevLowE = low;
      prevHighE = high;

      frames.push({
        t: Number((start / sr).toFixed(3)),
        rms,
        low,
        mid,
        high,
        drum
      });
    }

    const active = frames.filter(f => f.rms > 0.008);
    const src = active.length >= 6 ? active : frames;
    const sRms = src.map(f => f.rms).sort((a, b) => a - b);
    const sLow = src.map(f => f.low).sort((a, b) => a - b);
    const sDrum = src.map(f => f.drum).sort((a, b) => a - b);
    const sMid = src.map(f => f.mid).sort((a, b) => a - b);

    return {
      frameSec,
      duration: Number((n / sr).toFixed(2)),
      frames,
      stats: {
        rmsP25: _percentileSorted(sRms, 0.25),
        rmsP50: _percentileSorted(sRms, 0.50),
        rmsP75: _percentileSorted(sRms, 0.75),
        rmsP90: _percentileSorted(sRms, 0.90),
        lowP50: _percentileSorted(sLow, 0.50),
        lowP80: _percentileSorted(sLow, 0.80),
        drumP50: _percentileSorted(sDrum, 0.50),
        drumP80: _percentileSorted(sDrum, 0.80),
        midP50: _percentileSorted(sMid, 0.50)
      }
    };
  }

  function analyzeSongStructureFromEnvelopes(envData, lyricLines = [], opts = {}) {
    const frames = (envData && Array.isArray(envData.frames)) ? envData.frames : [];
    const frameSec = (envData && Number(envData.frameSec)) || 0.20;
    const duration = (envData && Number(envData.duration)) || (frames.length * frameSec);
    if (frames.length < 8 || duration < 4.0) {
      return {
        source: 'offline_scan',
        duration,
        sections: [],
        counts: { verse: 0, sub_verse: 0, im_drum: 0, build: 0, drop: 0 }
      };
    }

    const st = envData.stats || {};
    const rmsScale = Math.max(1e-4, st.rmsP90 || st.rmsP75 || 0.25);
    const lowScale = Math.max(1e-4, st.lowP80 || st.lowP50 || 0.15);
    const drumScale = Math.max(1e-4, st.drumP80 || st.drumP50 || 0.15);
    const midScale = Math.max(1e-4, st.midP50 || 0.12);
    const drumMedianNorm = Math.min(1.0, (st.drumP50 || 0) / drumScale);

    // Smooth per-frame normalized curves (0.8s centered window for energy/low, 0.6s for drum to keep sharp im_drum edges)
    const N = frames.length;
    const eNorm = new Float32Array(N);
    const lowNorm = new Float32Array(N);
    const drumNorm = new Float32Array(N);
    const midNorm = new Float32Array(N);
    const hasLyricAt = new Uint8Array(N);

    const winE = Math.max(1, Math.round(0.45 / frameSec));
    const winD = Math.max(1, Math.round(0.35 / frameSec));
    for (let i = 0; i < N; i++) {
      let se = 0, sl = 0, sm = 0, ce = 0;
      for (let j = Math.max(0, i - winE); j <= Math.min(N - 1, i + winE); j++) {
        se += frames[j].rms;
        sl += frames[j].low;
        sm += frames[j].mid;
        ce++;
      }
      let sd = 0, cd = 0;
      for (let j = Math.max(0, i - winD); j <= Math.min(N - 1, i + winD); j++) {
        sd += frames[j].drum;
        cd++;
      }
      eNorm[i] = Math.min(1.4, (se / ce) / rmsScale);
      lowNorm[i] = Math.min(1.4, (sl / ce) / lowScale);
      midNorm[i] = Math.min(1.4, (sm / ce) / midScale);
      drumNorm[i] = Math.min(1.4, (sd / cd) / drumScale);
    }

    const cleanLyrics = Array.isArray(lyricLines)
      ? lyricLines.filter(l => l && Number.isFinite(l.start)).map(l => ({
          start: Number(l.start),
          end: Number.isFinite(l.end) ? Number(l.end) : Number(l.start) + 2.5,
          text: String(l.text || '')
        })).sort((a, b) => a.start - b.start)
      : [];

    const firstLyricSec = cleanLyrics.length ? cleanLyrics[0].start : -1;
    const stanzaBreakTimes = [];
    for (let i = 0; i < cleanLyrics.length; i++) {
      const l = cleanLyrics[i];
      const f0 = Math.max(0, Math.floor((l.start - 0.6) / frameSec));
      const f1 = Math.min(N - 1, Math.ceil((l.end + 0.6) / frameSec));
      for (let f = f0; f <= f1; f++) hasLyricAt[f] = 1;
      if (i > 0) {
        const gap = l.start - cleanLyrics[i - 1].end;
        if (gap >= 2.0) stanzaBreakTimes.push(l.start);
      }
    }

    // Raw frame tagging: detect Drop, Im Drum (drum break/cutout), Build-up, Verse
    const rawTags = new Array(N);
    const drumMuteThresh = Math.max(0.22, Math.min(0.42, drumMedianNorm * 0.50));
    const introBound = Math.min(22, duration * 0.16);
    const outroBound = Math.max(duration * 0.82, duration - 24);

    for (let i = 0; i < N; i++) {
      const t = frames[i].t;
      const e = eNorm[i];
      const low = lowNorm[i];
      const drm = drumNorm[i];
      const mid = midNorm[i];

      const isDrop = (e >= 0.78 && (drm >= 0.62 || low >= 0.72)) || (e >= 0.90 && drm >= 0.48);
      const isImDrum = (t >= Math.min(8, introBound * 0.75) && t <= outroBound)
        && drm < drumMuteThresh
        && low < 0.46
        && (mid >= 0.24 || e < 0.30);

      if (isDrop) {
        rawTags[i] = 'drop';
      } else if (isImDrum) {
        rawTags[i] = 'im_drum';
      } else {
        rawTags[i] = 'verse';
      }
    }

    // Detect Build-up windows (2s..8s rising slope directly preceding a drop)
    const lookAheadFrames = Math.max(4, Math.round(3.0 / frameSec));
    for (let i = 0; i < N; i++) {
      if (rawTags[i] !== 'verse') continue;
      let nearDrop = false;
      for (let k = 1; k <= lookAheadFrames && i + k < N; k++) {
        if (rawTags[i + k] === 'drop') { nearDrop = true; break; }
      }
      if (!nearDrop) continue;
      const prevIdx = Math.max(0, i - Math.round(2.4 / frameSec));
      const slope = eNorm[i] - eNorm[prevIdx];
      if (slope >= 0.10 || (eNorm[i] >= 0.56 && drumNorm[i] >= 0.46)) {
        rawTags[i] = 'build';
      }
    }

    // Run-length encode into segments
    const buildRuns = (tags) => {
      const out = [];
      let s = 0;
      for (let i = 1; i <= tags.length; i++) {
        if (i === tags.length || tags[i] !== tags[s]) {
          out.push({ type: tags[s], startIdx: s, endIdx: i });
          s = i;
        }
      }
      return out;
    };

    const segStats = (sIdx, eIdx) => {
      let se = 0, sd = 0, sl = 0, sm = 0, lyr = 0;
      const c = Math.max(1, eIdx - sIdx);
      for (let i = sIdx; i < eIdx; i++) {
        se += eNorm[i];
        sd += drumNorm[i];
        sl += lowNorm[i];
        sm += midNorm[i];
        lyr += hasLyricAt[i];
      }
      return { avgE: se / c, avgD: sd / c, avgL: sl / c, avgM: sm / c, lyricRatio: lyr / c };
    };

    // Merge tiny flickers cleanly while keeping sharp im_drum breaks (>= 1.4s) intact
    let runs = buildRuns(rawTags);
    const minFramesByType = {
      im_drum: Math.max(4, Math.round(1.4 / frameSec)),
      build: Math.max(5, Math.round(1.8 / frameSec)),
      drop: Math.max(8, Math.round(3.0 / frameSec)),
      verse: Math.max(8, Math.round(3.0 / frameSec))
    };

    for (let pass = 0; pass < 3; pass++) {
      const next = [];
      for (let i = 0; i < runs.length; i++) {
        const r = runs[i];
        const lenF = r.endIdx - r.startIdx;
        const minF = minFramesByType[r.type] || 8;
        if (lenF < minF && runs.length > 1) {
          if (next.length > 0) {
            next[next.length - 1].endIdx = r.endIdx;
          } else if (i + 1 < runs.length) {
            runs[i + 1].startIdx = r.startIdx;
          } else {
            next.push(r);
          }
        } else if (next.length > 0 && next[next.length - 1].type === r.type) {
          next[next.length - 1].endIdx = r.endIdx;
        } else {
          next.push({ ...r });
        }
      }
      runs = next;
    }

    // Refine Intro & Outro cleanly (even when Intro + Verse 1 share a medium-energy opening run)
    if (runs.length >= 2) {
      const first = runs[0];
      const fDur = (first.endIdx - first.startIdx) * frameSec;
      const fSt = segStats(first.startIdx, first.endIdx);
      if (first.type !== 'drop') {
        if (firstLyricSec >= 3.5 && firstLyricSec <= 28 && firstLyricSec < first.endIdx * frameSec - 3.0) {
          const splitIdx = Math.max(first.startIdx + 4, Math.min(first.endIdx - 4, Math.round(firstLyricSec / frameSec)));
          runs.splice(0, 1,
            { type: 'intro', startIdx: first.startIdx, endIdx: splitIdx },
            { type: first.type, startIdx: splitIdx, endIdx: first.endIdx }
          );
        } else {
          // Detect quiet drumless intro transitioning into Verse 1 beat entrance
          const maxScan = Math.min(first.endIdx - 6, Math.round(24 / frameSec));
          let drumEnterIdx = -1;
          if (maxScan > 10 && drumNorm[Math.min(N - 1, 4)] < drumMuteThresh * 1.15) {
            for (let k = Math.round(3.5 / frameSec); k < maxScan; k++) {
              if (drumNorm[k] >= drumMuteThresh * 1.45 && eNorm[k] >= 0.32) {
                drumEnterIdx = k;
                break;
              }
            }
          }
          if (drumEnterIdx > first.startIdx + 4 && drumEnterIdx < first.endIdx - 4) {
            runs.splice(0, 1,
              { type: 'intro', startIdx: first.startIdx, endIdx: drumEnterIdx },
              { type: first.type, startIdx: drumEnterIdx, endIdx: first.endIdx }
            );
          } else if (fDur <= 22 && fSt.avgD < 0.62) {
            first.type = 'intro';
          }
        }
      }
      const last = runs[runs.length - 1];
      const lDur = (last.endIdx - last.startIdx) * frameSec;
      const lSt = segStats(last.startIdx, last.endIdx);
      if (last.type !== 'drop' && lDur >= 3.0 && lDur <= 32 && lSt.avgE < 0.68) {
        // If the trailing segment starts with active drums and fades out late, split the quiet tail as Outro
        const minSplit = Math.max(last.startIdx + 6, last.endIdx - Math.round(16 / frameSec));
        let fadeStartIdx = -1;
        if (lDur >= 16.0) {
          for (let k = minSplit; k < last.endIdx - 4; k++) {
            if (drumNorm[k] < drumMuteThresh * 1.1 && eNorm[k] < lSt.avgE * 0.72) {
              fadeStartIdx = k;
              break;
            }
          }
        }
        if (fadeStartIdx > last.startIdx + 5) {
          runs.splice(runs.length - 1, 1,
            { type: last.type, startIdx: last.startIdx, endIdx: fadeStartIdx },
            { type: 'outro', startIdx: fadeStartIdx, endIdx: last.endIdx }
          );
        } else if (lDur <= 20) {
          last.type = 'outro';
        }
      }
    }

    // Split long Verses into Verse + Sub-verse (Pre-Chorus / Verse 2) using stanza gaps or energy lift before Drop
    const expanded = [];
    for (let i = 0; i < runs.length; i++) {
      const r = runs[i];
      const segDur = (r.endIdx - r.startIdx) * frameSec;
      const nextRun = runs[i + 1];
      if (r.type === 'verse' && segDur >= 16.0) {
        const segStartSec = r.startIdx * frameSec;
        const segEndSec = r.endIdx * frameSec;
        // Prefer an authentic lyric stanza gap near the middle of the verse
        const midBreak = stanzaBreakTimes.find(bt => bt >= segStartSec + 6.5 && bt <= segEndSec - 5.5);
        if (midBreak) {
          const splitIdx = Math.round(midBreak / frameSec);
          const beforeSt = segStats(r.startIdx, splitIdx);
          const afterSt = segStats(splitIdx, r.endIdx);
          const secondIsSub = (nextRun && (nextRun.type === 'drop' || nextRun.type === 'build'))
            || (afterSt.avgE >= beforeSt.avgE * 1.12);
          expanded.push({ type: 'verse', startIdx: r.startIdx, endIdx: splitIdx });
          expanded.push({ type: secondIsSub ? 'sub_verse' : 'verse', startIdx: splitIdx, endIdx: r.endIdx });
          continue;
        }
        // Or if this long verse leads straight into a drop/build, split its rising tail into a Sub-verse!
        if (nextRun && (nextRun.type === 'drop' || nextRun.type === 'build')) {
          const splitIdx = Math.round(r.startIdx + (r.endIdx - r.startIdx) * 0.58);
          expanded.push({ type: 'verse', startIdx: r.startIdx, endIdx: splitIdx });
          expanded.push({ type: 'sub_verse', startIdx: splitIdx, endIdx: r.endIdx });
          continue;
        }
        // Very long instrumental/verse stretch (>= 28s): split into two contrasting verses
        if (segDur >= 28.0) {
          const midIdx = Math.round((r.startIdx + r.endIdx) * 0.5);
          expanded.push({ type: 'verse', startIdx: r.startIdx, endIdx: midIdx });
          expanded.push({ type: 'sub_verse', startIdx: midIdx, endIdx: r.endIdx });
          continue;
        }
      }
      expanded.push(r);
    }

    // Build final numbered sections with curated VERSE_ENVIRONMENTS realm assignments
    const verseEnvCycle = [1, 3, 4, 2, 0]; // Hoàng Hôn Sakura -> Tuyết Trăng Bạc -> Bình Minh Mơ -> Mưa Đêm Phố -> Sao Đêm
    const subVerseEnvCycle = [4, 2, 1, 3];
    const counts = { verse: 0, sub_verse: 0, im_drum: 0, build: 0, drop: 0 };
    const trackSeed = Math.abs(Math.floor(Number(opts.trackSeed) || 0));
    let lastEnvIdx = -1;
    let currentVerseNum = 0;

    const sections = expanded.map((r, idx) => {
      const start = Number((r.startIdx * frameSec).toFixed(2));
      const end = Number(Math.min(duration, r.endIdx * frameSec).toFixed(2));
      const stSeg = segStats(r.startIdx, r.endIdx);
      const type = r.type;
      let label = (STRUCTURE_SECTION_META[type] && STRUCTURE_SECTION_META[type].label) || 'Verse';
      let envIdx = 0;

      if (type === 'intro') {
        envIdx = trackSeed % VERSE_ENVIRONMENTS.length;
      } else if (type === 'verse') {
        counts.verse++;
        currentVerseNum = counts.verse;
        label = `Verse ${counts.verse}`;
        envIdx = verseEnvCycle[(counts.verse - 1 + trackSeed) % verseEnvCycle.length];
      } else if (type === 'sub_verse') {
        counts.sub_verse++;
        label = counts.sub_verse > 1 ? `Sub-verse ${counts.sub_verse}` : 'Sub-verse';
        envIdx = subVerseEnvCycle[(counts.sub_verse - 1 + trackSeed) % subVerseEnvCycle.length];
      } else if (type === 'im_drum') {
        counts.im_drum++;
        label = 'Im Drum';
        envIdx = (counts.im_drum % 2 === 1) ? 3 : 2; // Tuyết Trăng Bạc / Mưa Đêm Phố (serene hush contrast)
      } else if (type === 'build') {
        counts.build++;
        label = 'Build-up';
        envIdx = 0; // Đêm Sao Băng (gathering tension)
      } else if (type === 'drop') {
        counts.drop++;
        label = counts.drop > 1 ? `Drop ${counts.drop}` : 'Drop';
        envIdx = (counts.drop % 2 === 1) ? 5 : 0; // Bão Đêm Neon / Đêm Sao Băng
      } else if (type === 'outro') {
        envIdx = 4; // Bình Minh Mơ (gentle cooldown)
      }

      if (envIdx === lastEnvIdx && type !== 'intro') {
        envIdx = (envIdx + 1) % VERSE_ENVIRONMENTS.length;
      }
      lastEnvIdx = envIdx;

      return {
        index: idx,
        type,
        label,
        start,
        end,
        verseNumber: Math.max(1, currentVerseNum || 1),
        envIdx,
        color: (STRUCTURE_SECTION_META[type] && STRUCTURE_SECTION_META[type].color) || '#a78bfa',
        avgEnergy: Number(stSeg.avgE.toFixed(3)),
        drumRatio: Number(stSeg.avgD.toFixed(3))
      };
    });

    return {
      source: 'offline_scan',
      duration: Number(duration.toFixed(2)),
      sections,
      counts
    };
  }

  function parseExternalStructureJson(rawJson, fallbackDuration = 0) {
    let data = rawJson;
    if (typeof rawJson === 'string') {
      try { data = JSON.parse(rawJson); } catch (_) { return null; }
    }
    if (!data || typeof data !== 'object') return null;
    const rawList = Array.isArray(data.sections)
      ? data.sections
      : (Array.isArray(data.segments) ? data.segments : (Array.isArray(data) ? data : null));
    if (!rawList || !rawList.length) return null;

    const mapType = (lbl) => {
      const s = String(lbl || '').toLowerCase().trim();
      if (/im[_\s-]?drum|drum[_\s-]?break|break|silent|mute|inst/.test(s)) return 'im_drum';
      if (/sub[_\s-]?ver|pre[_\s-]?chorus|bridge|refrain/.test(s)) return 'sub_verse';
      if (/drop|chorus|hook|peak/.test(s)) return 'drop';
      if (/build|riser/.test(s)) return 'build';
      if (/intro/.test(s)) return 'intro';
      if (/outro|end/.test(s)) return 'outro';
      return 'verse';
    };

    const counts = { verse: 0, sub_verse: 0, im_drum: 0, build: 0, drop: 0 };
    const envByType = { intro: 0, verse: 1, sub_verse: 4, im_drum: 3, build: 0, drop: 5, outro: 4 };
    let maxEnd = Number(fallbackDuration) || 0;
    let vNum = 0;

    const sections = rawList
      .filter(item => item && Number.isFinite(Number(item.start)) && Number.isFinite(Number(item.end)) && Number(item.end) > Number(item.start))
      .sort((a, b) => Number(a.start) - Number(b.start))
      .map((item, idx) => {
        const start = Number(Number(item.start).toFixed(2));
        const end = Number(Number(item.end).toFixed(2));
        if (end > maxEnd) maxEnd = end;
        const type = mapType(item.type || item.label);
        if (type in counts) counts[type]++;
        if (type === 'verse') vNum = counts.verse;
        const defaultLbl = type === 'verse'
          ? `Verse ${counts.verse}`
          : (STRUCTURE_SECTION_META[type] ? STRUCTURE_SECTION_META[type].label : 'Verse');
        const label = (item.label && typeof item.label === 'string' && !/^(verse|chorus|inst|intro|outro|bridge|pre-chorus)$/i.test(item.label.trim()))
          ? item.label.trim()
          : defaultLbl;
        const envIdx = Number.isFinite(Number(item.envIdx))
          ? (((Math.floor(Number(item.envIdx)) % VERSE_ENVIRONMENTS.length) + VERSE_ENVIRONMENTS.length) % VERSE_ENVIRONMENTS.length)
          : ((type === 'verse' ? [1, 3, 4, 2, 0][(Math.max(0, counts.verse - 1)) % 5] : (envByType[type] ?? 0)));
        return {
          index: idx,
          type,
          label,
          start,
          end,
          verseNumber: Math.max(1, vNum || 1),
          envIdx,
          color: (STRUCTURE_SECTION_META[type] && STRUCTURE_SECTION_META[type].color) || '#a78bfa',
          avgEnergy: Number(item.avgEnergy) || 0.5,
          drumRatio: Number(item.drumRatio) || 0.5
        };
      });

    if (!sections.length) return null;
    return {
      source: 'external_json',
      duration: Number(maxEnd.toFixed(2)),
      sections,
      counts
    };
  }

  function lookupStructureAtTime(structureMap, timeSec) {
    if (!structureMap || !Array.isArray(structureMap.sections) || !structureMap.sections.length) {
      return {
        active: false,
        section: null,
        index: -1,
        nextSection: null,
        timeToNext: Infinity,
        progress: 0,
        isDrumMute: false,
        isDrop: false,
        isBuild: false,
        isSubVerse: false,
        isVerse: false,
        verseNumber: 1,
        sectionKey: '',
        label: '',
        envIdx: 0
      };
    }
    const t = Math.max(0, Number(timeSec) || 0);
    const list = structureMap.sections;
    let idx = list.length - 1;
    for (let i = 0; i < list.length; i++) {
      if (t < list[i].end || i === list.length - 1) {
        idx = i;
        break;
      }
    }
    const sec = list[idx];
    const nextSec = list[idx + 1] || null;
    const span = Math.max(0.05, sec.end - sec.start);
    const progress = Math.max(0, Math.min(1, (t - sec.start) / span));
    const timeToNext = nextSec ? Math.max(0, nextSec.start - t) : Infinity;

    return {
      active: true,
      section: sec,
      index: idx,
      nextSection: nextSec,
      timeToNext,
      progress,
      isDrumMute: sec.type === 'im_drum',
      isDrop: sec.type === 'drop',
      isBuild: sec.type === 'build',
      isSubVerse: sec.type === 'sub_verse',
      isVerse: sec.type === 'verse',
      verseNumber: sec.verseNumber || 1,
      sectionKey: `${idx}:${sec.type}:${sec.start}`,
      label: sec.label || '',
      envIdx: sec.envIdx ?? 0
    };
  }

  function blendAtmosphereWithVerse(baseAtmos, verseSnap) {
    if (!baseAtmos || !verseSnap || !verseSnap.env) return baseAtmos;
    const w = Math.max(0, Math.min(1, Number(verseSnap.overrideWeight) || 0));
    if (w <= 0.005) return baseAtmos;
    const v = verseSnap.env;
    const lerp = (a, b) => a + (b - a) * w;
    const clampTint = (arrA, arrB) => [
      Math.max(0.35, Math.min(1.12, lerp(arrA[0], arrB[0]))),
      Math.max(0.35, Math.min(1.12, lerp(arrA[1], arrB[1]))),
      Math.max(0.35, Math.min(1.12, lerp(arrA[2], arrB[2])))
    ];
    return {
      phase: w >= 0.45 ? v.timePhase : baseAtmos.phase,
      label: w >= 0.45 ? v.label : baseAtmos.label,
      hour: lerp(baseAtmos.hour ?? 23, v.hour ?? 23),
      nightFactor: Math.max(0, Math.min(1, lerp(baseAtmos.nightFactor ?? 0.9, v.nightFactor ?? 0.9))),
      starVisibility: Math.max(0, Math.min(1, lerp(baseAtmos.starVisibility ?? 0.8, v.starVisibility ?? 0.8))),
      skyTint: clampTint(baseAtmos.skyTint || [0.85, 0.88, 1.05], v.skyTint),
      rayTint: clampTint(baseAtmos.rayTint || [0.55, 0.65, 1.0], v.rayTint),
      shadowTint: clampTint(baseAtmos.shadowTint || [0.8, 0.82, 1.02], v.shadowTint),
      hiTint: clampTint(baseAtmos.hiTint || [1.0, 0.98, 1.05], v.hiTint),
      windowGlowRgb: w >= 0.45 ? v.windowGlowRgb : baseAtmos.windowGlowRgb,
      dustRgb: w >= 0.45 ? v.dustRgb : baseAtmos.dustRgb,
      shaftRgb: w >= 0.45 ? v.shaftRgb : null,
      bokehRgb: w >= 0.45 ? v.bokehRgb : null,
      ambientWashRgb: v.ambientWashRgb || v.windowGlowRgb || '166, 158, 255',
      ambientWashAlpha: (v.ambientWashAlpha || 0.14) * w,
      rimWashRgb: v.rimWashRgb || v.bokehRgb || '148, 138, 255',
      fxStyle: v.fxStyle || v.weatherMode || 'stars',
      verseWeight: w
    };
  }

  function computeAmbientMixTargets(cfgObj = {}, weatherMode = 'clear', weatherIntensity = 1.0, audioEnergy = 0, affectionMax = 0, holdActive = false, muted = false) {
    const enabled = Boolean(cfgObj.ambientEnabled) && !muted;
    const master = enabled ? Math.max(0, Math.min(1, Number(cfgObj.ambientVolume ?? 0.45))) : 0;
    if (master <= 0.001) {
      return { active: false, master: 0, duckFactor: 1.0, rain: 0, wind: 0, purr: 0, vinyl: 0 };
    }
    const e = Math.max(0, Math.min(1.5, Number(audioEnergy) || 0));
    const duckFactor = Math.max(0.34, Math.min(1.0, 1.0 - e * 0.62));
    const wInt = Math.max(0.15, Math.min(1.5, Number(weatherIntensity ?? 1.0)));
    const autoW = cfgObj.ambientAutoWeather !== false;

    let rainBase = 0.0;
    let windBase = 0.22;
    let vinylBase = 0.14;
    if (autoW) {
      if (weatherMode === 'rain') {
        rainBase = 0.36 * Math.min(1.25, wInt);
        windBase = 0.16 * Math.min(1.2, wInt);
        vinylBase = 0.10;
      } else if (weatherMode === 'snow') {
        rainBase = 0.0;
        windBase = 0.32 * Math.min(1.25, wInt);
        vinylBase = 0.13;
      } else if (weatherMode === 'sakura') {
        rainBase = 0.0;
        windBase = 0.24 * Math.min(1.2, wInt);
        vinylBase = 0.15;
      } else {
        rainBase = 0.0;
        windBase = 0.11;
        vinylBase = 0.17;
      }
    } else {
      rainBase = 0.34;
      windBase = 0.24;
      vinylBase = 0.16;
    }

    const aff = Math.max(0, Math.min(1, Number(affectionMax) || 0));
    const purrRaw = holdActive ? (0.14 + aff * 0.24) : (aff > 0.06 ? aff * 0.20 : 0.05);

    const effMaster = master * duckFactor;
    return {
      active: true,
      master: effMaster,
      duckFactor,
      rain:  cfgObj.ambientRain  !== false ? Math.min(0.46, rainBase  * effMaster) : 0,
      wind:  cfgObj.ambientWind  !== false ? Math.min(0.40, windBase  * effMaster) : 0,
      purr:  cfgObj.ambientPurr  !== false ? Math.min(0.42, purrRaw   * master * Math.max(0.55, duckFactor)) : 0,
      vinyl: cfgObj.ambientVinyl !== false ? Math.min(0.28, vinylBase * effMaster) : 0
    };
  }

  function createCompanionLifeState() {
    return {
      idleSec: 0,
      drowsy: 0,
      cozy: 0,
      mood: 'relaxed',
      wakePerk: 0,
      breathPhase: 0,
      twitchWait: { left: 4.2, center: 6.5, right: 3.6 },
      twitchPulse: { left: 0, center: 0, right: 0 },
      lastActivitySig: 0
    };
  }

  function stepCompanionLifeState(life, dt, ctx = {}) {
    const d = Math.max(0.001, Math.min(0.1, Number(dt) || 0.016));
    const playing = Boolean(ctx.playing);
    const pointerActive = Boolean(ctx.pointerActive);
    const holdChar = ctx.holdChar || null;
    const affectionMax = Math.max(0, Math.min(1, Number(ctx.affectionMax) || 0));
    const hourFloat = Number.isFinite(Number(ctx.hourFloat)) ? Number(ctx.hourFloat) : 22;
    const weatherMode = String(ctx.weatherMode || 'clear');
    const reducedMotion = Boolean(ctx.reducedMotion);

    const engaged = playing || pointerActive || Boolean(holdChar);
    if (engaged) {
      if (life.drowsy > 0.25) {
        life.wakePerk = Math.max(life.wakePerk || 0, Math.min(1.0, life.drowsy * 0.95));
      }
      life.idleSec = 0;
    } else {
      life.idleSec = Math.min(300, (life.idleSec || 0) + d);
    }

    const isLateNight = (hourFloat >= 0 && hourFloat < 5.5) || hourFloat >= 23.0;
    const drowsyThreshold = isLateNight ? 18.0 : 28.0;
    const drowsyTarget = (!engaged && life.idleSec >= drowsyThreshold)
      ? Math.min(1.0, (life.idleSec - drowsyThreshold) / 14.0)
      : 0.0;

    const dRate = drowsyTarget > life.drowsy ? 0.65 : 3.4;
    life.drowsy += (drowsyTarget - (life.drowsy || 0)) * (1 - Math.exp(-d * dRate));
    if (life.drowsy < 0.003 && drowsyTarget === 0) life.drowsy = 0;

    const cozyTarget = Math.min(1.0, affectionMax * 0.85 + ((weatherMode === 'rain' || weatherMode === 'snow') ? 0.28 : 0) + (holdChar ? 0.35 : 0));
    life.cozy += (cozyTarget - (life.cozy || 0)) * (1 - Math.exp(-d * 1.4));

    life.wakePerk = Math.max(0, (life.wakePerk || 0) - d * 1.65);

    // Organic breath cadence slows gently when drowsy (1.0 -> 0.72)
    const breathRate = 1.0 - life.drowsy * 0.28;
    life.breathPhase = ((life.breathPhase || 0) + d * breathRate) % 10000;

    // Subtle independent kemono ear micro-twitches (strictly bounded <= 0.045)
    const rmScale = reducedMotion ? 0.35 : 1.0;
    const periods = { left: 5.8, center: 7.4, right: 4.9 };
    const chars = ['left', 'center', 'right'];
    for (const ch of chars) {
      life.twitchWait[ch] = (life.twitchWait[ch] ?? periods[ch]) - d;
      if (life.twitchWait[ch] <= 0) {
        life.twitchWait[ch] = periods[ch] * (0.75 + ((Math.sin((life.breathPhase + ch.length) * 3.7) * 0.5 + 0.5) * 0.65));
        if (life.drowsy < 0.75) {
          life.twitchPulse[ch] = 0.036 * rmScale;
        }
      }
      life.twitchPulse[ch] = Math.max(0, (life.twitchPulse[ch] || 0) - d * 0.14);
    }

    let mood = 'relaxed';
    if (life.drowsy > 0.45) mood = 'drowsy';
    else if (holdChar || life.cozy > 0.52) mood = 'cozy';
    else if (playing || pointerActive) mood = 'alert';
    life.mood = mood;

    return {
      mood,
      drowsy: life.drowsy,
      cozy: life.cozy,
      breathRate,
      breathPhase: life.breathPhase,
      sleepyLid: Math.min(0.32, life.drowsy * 0.28) * (reducedMotion ? 0.6 : 1.0),
      sleepyNod: Math.min(0.012, life.drowsy * 0.0085 * (0.5 + 0.5 * Math.sin(life.breathPhase * 0.55))) * rmScale,
      earDroop: Math.min(0.035, life.drowsy * 0.028) * rmScale,
      wakePerk: life.wakePerk * rmScale,
      earTwitch: {
        left: Math.min(0.045, life.twitchPulse.left),
        center: Math.min(0.045, life.twitchPulse.center),
        right: Math.min(0.045, life.twitchPulse.right)
      }
    };
  }

