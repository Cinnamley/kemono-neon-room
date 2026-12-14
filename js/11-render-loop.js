'use strict';
// Main 60FPS hierarchical render loop & Solo character render pipelines

  // =========================================================================
  // 9. MAIN 60FPS HIERARCHICAL RENDER LOOP (ZERO CHARACTER AUDIO-BOUNCING!)
  // =========================================================================
  function resize() {
    const vp = document.getElementById('viewport');
    const dpr = Math.min(window.devicePixelRatio || 1, wallpaper.eco ? 1 : 2);
    // Cap software rasterization by pixels, preserving native detail on small displays.
    const pixelBudget = wallpaper.eco ? 480 * 270 : 960 * 540;
    const area = Math.max(1, vp.clientWidth * vp.clientHeight);
    const glScale = IS_SOFTWARE_GL ? Math.min(dpr, Math.sqrt(pixelBudget / area))
      : wallpaper.eco ? dpr * .8 : dpr;
    const w = Math.max(320, Math.round(vp.clientWidth * dpr));
    const h = Math.max(180, Math.round(vp.clientHeight * dpr));
    const gw = Math.max(320, Math.round(vp.clientWidth * glScale));
    const gh = Math.max(180, Math.round(vp.clientHeight * glScale));
    if (glCanvas.width !== gw || glCanvas.height !== gh) {
      glCanvas.width = gw; glCanvas.height = gh;
      gl.viewport(0, 0, gw, gh);
    }
    if (fxCanvas.width !== w || fxCanvas.height !== h) {
      fxCanvas.width = w; fxCanvas.height = h;
    }
  }
  window.addEventListener('resize', resize);
  resize();

  let lastTime = performance.now();
  let meterFrame = 0;
  let nightVal = cfg.nightTheme ? 1.0 : 0.0;
  let fisheyeEnv = 0.0;

  function tick(now) {
    if (IS_SOFTWARE_GL) setTimeout(() => requestAnimationFrame(tick), wallpaper.eco ? 100 : 50);
    else requestAnimationFrame(tick);
    const music = audioState.playing || (audioState.weActive && audioState.energy > .01) || (weMedia.active && weMedia.playing);
    if (glContextLost || !wallpaper.due(now, music)) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const t = now / 1000;

    updateAudioAnalysis(dt);

    // Smooth Cinematic Hold-on-Character & Selected-Hub Focus Envelope
    const effectiveFocusChar = holdState.active || resolveHubFocusChar(activeHubId);
    if (effectiveFocusChar) holdState.lastChar = effectiveFocusChar;
    const holdTarget = effectiveFocusChar ? 1.0 : 0.0;
    // Keep release velocity continuous even when a panel is dismissed at full zoom.
    const holdRate = effectiveFocusChar ? 5.8 : 3.55;
    holdState.progress += (holdTarget - holdState.progress) * (1 - Math.exp(-dt * holdRate));
    if (holdState.progress < 0.0002 && !effectiveFocusChar) {
      holdState.progress = 0;
      holdState.lastChar = null;
    }
    for (const key of ['left', 'center', 'right']) {
      const tk = effectiveFocusChar === key ? 1.0 : 0.0;
      holdState.vals[key] += (tk - holdState.vals[key]) * (1 - Math.exp(-dt * holdRate));
    }
    if (vpNode) {
      vpNode.dataset.holdChar = effectiveFocusChar || 'none';
      vpNode.dataset.holdProgress = holdState.progress.toFixed(3);
      vpNode.dataset.focusMode = activeHubId ? 'hub' : (holdState.active ? 'hold' : 'none');
    }

    // True Cinematic Gimbal Crane Camera (organic irrational-harmonic drift + beat lens punch + hold dolly focus)
    const autoDamp = 1.0 - holdState.progress * 0.65;
    const autoX = cfg.autoCam
      ? (Math.sin(t * 0.37) * 0.52 + Math.sin(t * 0.19 + 1.1) * 0.28 + Math.cos(t * 0.61 + 2.4) * 0.12) * autoDamp
      : 0;
    const autoY = cfg.autoCam
      ? (Math.cos(t * 0.29) * 0.38 + Math.sin(t * 0.51) * 0.16 + Math.sin(t * 0.13 + 0.7) * 0.14) * autoDamp
      : 0;
    mouse.x += ((mouse.tx + autoX) - mouse.x) * (1 - Math.exp(-dt * 3.0));
    mouse.y += ((mouse.ty + autoY) - mouse.y) * (1 - Math.exp(-dt * 3.0));

    const A = cfg.audio, S = cfg.spring, B = cfg.breath, Hflow = cfg.hair;
    const sub   = audioState.subEnv * A;
    const bass  = audioState.bassEnv * A;
    const mid   = audioState.midEnv * A;
    const vocal = audioState.vocalEnv * A;
    const high  = audioState.highEnv * A;
    const drop  = audioState.dropIntensity * A;

    const isAudioPlayingForLife = audioState.playing || audioState.weActive || (weMedia.active && weMedia.playing);
    const pointerRecentlyActive = (t - lastPointerMoveSec) < 3.5;
    const lifeRes = stepCompanionLifeState(companionLifeState, dt, {
      playing: isAudioPlayingForLife,
      pointerActive: pointerRecentlyActive,
      holdChar: holdState.active,
      affectionMax: Math.max(socialBond.affection.left, socialBond.affection.center, socialBond.affection.right),
      hourFloat: getLocalHourFloat(),
      weatherMode: effectiveWeatherMode || cfg.weatherMode,
      reducedMotion: prefersReducedMotion
    });
    const bp = lifeRes.breathPhase;

    // Purely organic, calm, asynchronous character idle breathing (slows deeply when drowsy late at night)
    const breathDepth = B * (1.0 + lifeRes.drowsy * 0.16);
    const cBreath = (Math.sin(bp * 1.45) * 0.5 + 0.5) * breathDepth;
    const lBreath = (Math.sin(bp * 1.32 + 1.9) * 0.5 + 0.5) * breathDepth;
    const rBreath = (Math.sin(bp * 1.38 + 3.7) * 0.5 + 0.5) * breathDepth;

    // Step autonomous kemono ear twitches, tail flicks & unified room breeze (with smooth drop swell)
    stepKemonoMicroBehavior(dt, t, S);
    const light = stepWindowLight(windowLight, dt, bass, mid, high);
    const gust = prefersReducedMotion ? 0 : light.wind;
    const breezeBoost = springs.breeze.step(drop * 0.42 + gust * .56, dt);
    const roomBreeze = computeUnifiedBreeze(t, audioState.energy * A + drop * 0.35, breezeBoost);

    // Subtle, spring-damped acoustic ear perk on musical transients (organic, never jerky!)
    if (audioState.kickHit > 0.25 && A > 0.05 && S > 0.05) {
      const eKick = audioState.kickHit * A * S * 0.042;
      springs.lEarL.impulse(eKick);
      springs.lEarR.impulse(-eKick * 0.85);
      springs.rEarL.impulse(-eKick * 0.72);
      springs.rEarR.impulse(eKick * 0.82);
    }
    if (audioState.hatHit > 0.30 && A > 0.05 && S > 0.05) {
      const eHat = audioState.hatHit * A * S * 0.036;
      springs.cEarL.impulse(eHat * 0.75);
      springs.cEarR.impulse(-eHat * 0.85);
      if (drop > 0.32 && propFx.haloChimes.length < 3) {
        propFx.haloChimes.push({ p: 0 });
        springs.haloRipple.impulse(0.22 * audioState.hatHit * A);
      }
    }

    // Expressive gentle reaction while user holds pointer on a character + BPM Beat-Grid Stereo 3-Character Groove
    const hC = holdState.vals.center, hL = holdState.vals.left, hR = holdState.vals.right;
    const petX = holdState.petDx * 0.055;
    const isAudioPlayingForBpm = isAudioPlayingForLife;
    const bpmSnap = stepBpmTracker(bpmState, {
      kickHit: audioState.kickHit,
      snareHit: audioState.snareHit,
      energy: audioState.energy * A,
      playing: isAudioPlayingForBpm
    }, dt, {
      enabled: cfg.bpmStereoGroove,
      reducedMotion: prefersReducedMotion
    });
    const stereoGroove = computeStereoCharacterGroove(bpmSnap, audioState, holdState.vals, {
      enabled: cfg.bpmStereoGroove,
      reducedMotion: prefersReducedMotion,
      springScale: S,
      audioScale: A
    });
    const sgC = stereoGroove.center, sgL = stereoGroove.left, sgR = stereoGroove.right;

    // Center character collar-locked 2.5D head micro-tilt + independent ears, silky hair & celestial halo
    const wakeBoost = lifeRes.wakePerk * 0.038 * S;
    const cHeadRot = springs.cHead.step(computeHeadNeckTilt(Math.sin(t * 0.72 + 0.4), mouse.x, hC, holdState.petDx, S) + sgC.headRot, dt);
    const cHeadNod = springs.cNod.step(Math.sin(bp * 1.45 - 0.5) * 0.0022 * B + lifeRes.sleepyNod + sgC.headNod, dt);
    const cEarL    = springs.cEarL.step((Math.sin(t * 1.15) * 0.034 + hC * (0.075 + Math.sin(t * 3.2) * 0.035 + petX) + lifeRes.earTwitch.center + wakeBoost - lifeRes.earDroop) * S + sgC.earL, dt);
    const cEarR    = springs.cEarR.step((Math.cos(t * 1.08) * 0.034 - hC * (0.075 + Math.cos(t * 3.0) * 0.035 - petX) - lifeRes.earTwitch.center - wakeBoost + lifeRes.earDroop) * S + sgC.earR, dt);
    const cHairL   = springs.cHairL.step((Math.sin(t * 0.90) * 0.009 - cHeadRot * 0.16 + roomBreeze.waveAt(0.42) * 0.0045 + hC * Math.sin(t * 2.2) * 0.012) * Hflow, dt);
    const cHairR   = springs.cHairR.step((Math.cos(t * 0.84) * 0.009 - cHeadRot * 0.16 + roomBreeze.waveAt(0.58) * 0.0045 + hC * Math.cos(t * 2.1) * 0.012) * Hflow, dt);
    const cHaloY   = springs.cHaloY.step(Math.sin(t * 1.55) * 0.009 - hC * 0.018 + sgC.haloY, dt);
    const cHaloR   = springs.cHaloR.step(Math.sin(t * 0.95) * 0.048 + hC * (Math.sin(t * 2.4) * 0.085 + petX * 1.0) + sgC.haloRot, dt);
    const haloRip  = springs.haloRipple.step(0, dt);

    // Left bunny collar-locked micro-tilt, floppy bunny ears, squishy plushie & lively tail wag
    const lHeadRot = springs.lHead.step(computeHeadNeckTilt(Math.sin(t * 0.66 + 1.9), mouse.x, hL, holdState.petDx, S) + lifeRes.sleepyNod * 0.8 + sgL.headRot, dt);
    const lEarL    = springs.lEarL.step((Math.sin(t * 1.22 + 0.8) * 0.042 + hL * (0.085 + Math.sin(t * 3.5) * 0.045 + petX) + lifeRes.earTwitch.left + wakeBoost - lifeRes.earDroop * 0.85) * S + sgL.earL, dt);
    const lEarR    = springs.lEarR.step((Math.cos(t * 1.12 + 1.1) * 0.042 - hL * (0.080 + Math.cos(t * 3.3) * 0.042 - petX) - lifeRes.earTwitch.left - wakeBoost + lifeRes.earDroop * 0.85) * S + sgL.earR, dt);
    const lTail    = springs.lTail.step((Math.sin(t * 1.35 + 0.5) * 0.065 + hL * Math.sin(t * 5.2) * 0.115) * S + sgL.tail, dt);
    const plushSqV = springs.plushSquish.step(sgL.plushBounce, dt);
    const plushTlt = springs.plushTilt.step(0, dt);

    // Right fox collar-locked micro-tilt, attentive fox ears, breeze-swept hair & elastic tail swish
    const rHeadRot = springs.rHead.step(computeHeadNeckTilt(Math.sin(t * 0.70 + 3.4), mouse.x, hR, holdState.petDx, S) - lifeRes.sleepyNod * 0.75 + sgR.headRot, dt);
    const rEarL    = springs.rEarL.step((Math.sin(t * 1.18 + 2.1) * 0.030 + hR * (0.072 + Math.sin(t * 3.3) * 0.032 + petX) + lifeRes.earTwitch.right + wakeBoost - lifeRes.earDroop * 0.8) * S + sgR.earL, dt);
    const rEarR    = springs.rEarR.step((Math.cos(t * 1.05 + 1.7) * 0.036 - hR * (0.078 + Math.cos(t * 3.1) * 0.036 - petX) - lifeRes.earTwitch.right - wakeBoost + lifeRes.earDroop * 0.8) * S + sgR.earR, dt);
    const rHairR   = springs.rHairR.step((Math.sin(t * 0.96 + 1.5) * 0.009 - rHeadRot * 0.16 + roomBreeze.waveAt(0.84) * 0.0052 + hR * Math.sin(t * 2.3) * 0.014) * Hflow, dt);
    const rTail    = springs.rTail.step((Math.sin(t * 1.28 + 2.4) * 0.075 + hR * Math.sin(t * 4.4) * 0.125) * S + sgR.tail, dt);
    const propHpV  = springs.propHeadphones.step(0, dt);
    const propLpV  = springs.propLaptop.step(0, dt);

    const P_M = cfg.musicPunch;
    if (audioState.kickHit > 0.01) springs.fxKick.impulse(1.55 * audioState.kickHit * A * P_M);
    const liveLevel = audioState.musicDrive * A * P_M;

    // Fisheye music envelope: INSTANT attack upward, smooth exponential release downward
    const fishTarget = Math.min(1.5, (audioState.kickHit > 0.01 ? audioState.kickHit * 0.95 * A * P_M : 0) + bass * 0.42 * P_M);
    if (fishTarget >= fisheyeEnv) {
      fisheyeEnv = fishTarget;
    } else {
      fisheyeEnv += (fishTarget - fisheyeEnv) * (1 - Math.exp(-dt * 4.2));
    }
    if (audioState.snareHit > 0.01) springs.fxSnare.impulse(1.85 * audioState.snareHit * A);
    const fxKick  = Math.max(0, Math.min(1.5, springs.fxKick.step(liveLevel * 0.38, dt)));
    const fxSnare = Math.max(0, Math.min(1.5, springs.fxSnare.step(0, dt)));

    const P = cfg.parallax;
    // Multi-plane Hitchcock dolly zoom + handheld cinema breath + beat micro-punch + character hold dolly-in
    const camBreath = cfg.autoCam
      ? (Math.sin(t * 0.34) * 0.022 + Math.cos(t * 0.17) * 0.011 + Math.sin(t * 0.09 + 1.2) * 0.007) * autoDamp
      : 0;
    const dollyKick = fxKick * 0.028 * Math.min(1.5, P);
    const shakeX = (fxKick * Math.sin(t * 23.0) * 0.0038 + fxSnare * Math.cos(t * 31.0) * 0.0026) * P_M * (1.0 - holdState.progress * 0.6);
    const shakeY = (fxKick * Math.cos(t * 19.0) * 0.0032 + fxSnare * Math.sin(t * 27.0) * 0.0022) * P_M * (1.0 - holdState.progress * 0.6);

    // Open the frame to include the window. Leave portrait cameras unchanged.
    const roomLight = cfg.filtersMaster ? cfg.fxAurora * (1 - soloState.progress) : 0;
    const restBaseScale = 1.145 - .11*roomLight + Math.max(0, P - 1.0) * 0.085
      + (camBreath + dollyKick * 0.42) * (1 - .68*roomLight);

    // Resolve active lyric frame & step Real-Time Music Section Director + Drop Show choreography
    const effAudioTime = getEffectiveAudioTime();
    const lyricFrame = resolveActiveLyricFrame(effAudioTime, t);
    const bgDimTarget = (lyricFrame && lyricFrame.isShortBgMode) ? 1.0 : 0.0;
    const bgDimRate = bgDimTarget > bgLyricDim ? 8.5 : 5.2;
    bgLyricDim += (bgDimTarget - bgLyricDim) * (1 - Math.exp(-dt * bgDimRate));
    if (bgLyricDim < 0.002 && bgDimTarget === 0) bgLyricDim = 0;

    const isPlayingForDirector = audioState.playing || audioState.weActive || (weMedia.active && weMedia.playing);
    const usingWeForStruct = weMedia.active && !audioState.playing;
    const structCurSec = Number(audioEl.currentTime) || 0;
    const mv=cfg.mvMode&&!prefersReducedMotion&&!hasCustomAudio&&!usingWeForStruct
      ?mvFrame(activeBuiltinTrackId,structCurSec):null;
    lastStructureSnap = (!usingWeForStruct && activeSongStructure)
      ? lookupStructureAtTime(activeSongStructure, structCurSec)
      : lookupStructureAtTime(null, 0);
    const activeLineObj = (lyricFrame && lyricFrame.chunk)
      ? lyricState.lines.find(ln => ln.start <= lyricFrame.chunk.start + 0.05 && ln.end >= lyricFrame.chunk.start - 0.05)
      : null;
    stepMusicSectionDirector(
      directorState,
      {
        energy: audioState.energy * A,
        subEnv: sub,
        bassEnv: bass,
        midEnv: mid,
        vocalEnv: vocal,
        highEnv: high,
        kickHit: audioState.kickHit,
        snareHit: audioState.snareHit,
        hatHit: audioState.hatHit,
        dropIntensity: audioState.dropIntensity,
        stereoPan: audioState.stereoPan,
        playing: isPlayingForDirector
      },
      {
        hasLyric: Boolean(lyricFrame && lyricFrame.chunk),
        isWhisper: Boolean(activeLineObj && activeLineObj.adlibOnly),
        isShortBg: Boolean(lyricFrame && lyricFrame.isShortBgMode),
        hasLyricsLoaded: lyricState.chunks.length > 0
      },
      dt,
      { enabled: cfg.autoDirector, intensity: cfg.dropShowIntensity, structureSnap: lastStructureSnap }
    );
    const dropFx = computeDropShowVisuals(
      directorState,
      audioState,
      t,
      holdState.progress,
      prefersReducedMotion,
      cfg.dropShowIntensity
    );
    lastDropFx = dropFx;

    if (lyricFrame && lyricFrame.wordKey) {
      if (lyricFrame.wordKey !== lyricCamState.lastWordKey) {
        lyricCamState.lastWordKey = lyricFrame.wordKey;
        const camD = lyricFrame.cameraDamp ?? 1.0;
        const cue = computeWordCameraCue(lyricFrame.layout, lyricFrame.activeWordIdx, lyricFrame.chunk.words.length, restBaseScale);
        lyricCamState.targetX = cue.targetX * camD;
        lyricCamState.targetY = cue.targetY * camD;
        lyricCamState.targetZoom = cue.targetZoom * camD;
        lyricCamState.targetRoll = cue.targetRoll * camD;
        springs.lyricCamX.impulse(cue.impX * camD);
        springs.lyricCamY.impulse(cue.impY * camD);
        springs.lyricCamZoom.impulse(cue.impZoom * camD);
        springs.lyricCamRoll.impulse(cue.impRoll * camD);
      }
    } else {
      lyricCamState.lastWordKey = '';
      lyricCamState.targetX = 0;
      lyricCamState.targetY = 0;
      lyricCamState.targetZoom = 0;
      lyricCamState.targetRoll = 0;
    }

    const lyricCamWeight = (1.0 - holdState.progress * 0.85) * (cfg.showLyrics ? (cfg.autoCam ? 1.0 : 0.55) : 0.0);
    const lCamX    = springs.lyricCamX.step(lyricCamState.targetX, dt) * lyricCamWeight;
    const lCamY    = springs.lyricCamY.step(lyricCamState.targetY, dt) * lyricCamWeight;
    const lCamZoom = Math.max(-0.015, springs.lyricCamZoom.step(lyricCamState.targetZoom, dt)) * lyricCamWeight;
    const lCamRoll = springs.lyricCamRoll.step(lyricCamState.targetRoll, dt) * lyricCamWeight;

    lastTriggerRes = stepSpectrumTriggerEngine(
      spectrumTriggerState,
      { bins: Array.from(audioState.spec24), zones: audioState.specZones, centroid: audioState.specCentroid },
      {
        energy: audioState.energy * A,
        kickHit: audioState.kickHit,
        snareHit: audioState.snareHit,
        vocalEnv: vocal,
        dropIntensity: audioState.dropIntensity,
        stereoPan: audioState.stereoPan,
        playing: isPlayingForDirector
      },
      dt,
      {
        enabled: cfg.cinemaMode && cfg.cinemaShotMode === 'auto',
        sensitivity: cfg.triggerSens,
        zones: { sub: cfg.trigSub, bass: cfg.trigBass, vocal: cfg.trigVocal, air: cfg.trigAir },
        reducedMotion: prefersReducedMotion
      }
    );
    const cineFx = stepCinemaDirector(
      cinemaDirectorState,
      lastTriggerRes,
      directorState,
      { playing: isPlayingForDirector, energy: audioState.energy * A },
      dt,
      {
        enabled: cfg.cinemaMode,
        shotMode: cfg.cinemaShotMode,
        scopeEnabled: cfg.cinemaScope,
        holdProgress: holdState.progress,
        baseScale: restBaseScale,
        reducedMotion: prefersReducedMotion,
        timeSec: t
      }
    );
    lastCineFx = cineFx;

    if (vpNode) {
      vpNode.dataset.bgLyricDim = bgLyricDim.toFixed(3);
      vpNode.dataset.lyricCamWord = lyricCamState.lastWordKey || 'none';
      vpNode.dataset.lyricCamZoom = lCamZoom.toFixed(4);
      vpNode.dataset.musicSection = directorState.section;
      vpNode.dataset.dropShow = directorState.dropShowMix.toFixed(3);
      vpNode.dataset.bpm = bpmSnap.bpm.toFixed(1);
      vpNode.dataset.bpmConf = bpmSnap.confidence.toFixed(2);
      vpNode.dataset.barBeat = String(bpmSnap.barBeat);
      vpNode.dataset.cinemaShot = cineFx.shot;
      vpNode.dataset.cinemaTrigger = cineFx.triggerBand || 'none';
      vpNode.dataset.cinemaScope = cineFx.scopeMix.toFixed(3);
      vpNode.dataset.cinemaDof = cineFx.dof.toFixed(3);
      vpNode.dataset.specCentroid = audioState.specCentroid.toFixed(3);
      vpNode.dataset.songStructure = activeSongStructure ? 'ready' : structureScanStatus;
      vpNode.dataset.songSection = (lastStructureSnap && lastStructureSnap.active && lastStructureSnap.section) ? lastStructureSnap.section.type : 'none';
      vpNode.dataset.songSectionLabel = (lastStructureSnap && lastStructureSnap.active) ? (lastStructureSnap.label || '') : '';
    }

    const focusMeta = holdState.lastChar ? CHAR_META[holdState.lastChar].focus : null;
    const holdCam = computeHoldCameraOffset(focusMeta, holdState.progress, restBaseScale);

    // Step Verse-Reactive Environment Morphing Engine (driven by offline structure map when available, else real-time LRC/audio)
    lastVerseEnv = stepVerseEnvironmentDirector(
      verseEnvState,
      {
        playing: isPlayingForDirector,
        section: directorState.section,
        lyricGapSec: directorState.lyricGapSec,
        hasLyric: Boolean(lyricFrame && lyricFrame.chunk),
        lineKey: activeLineObj ? `${activeLineObj.start.toFixed(2)}:${activeLineObj.text}` : '',
        hasLyricsLoaded: lyricState.chunks.length > 0,
        barBeat: bpmSnap.barBeat,
        energy: audioState.energy * A,
        structure: lastStructureSnap
      },
      dt,
      { enabled: cfg.verseEnv, reducedMotion: prefersReducedMotion }
    );
    const verseEnvActiveNow = Boolean(cfg.verseEnv && lastVerseEnv.overrideWeight >= 0.45);
    effectiveWeatherMode = verseEnvActiveNow ? lastVerseEnv.env.weatherMode : cfg.weatherMode;
    effectiveWeatherIntensity = verseEnvActiveNow
      ? Math.max(0, Math.min(1.5, cfg.weatherIntensity * lastVerseEnv.env.weatherIntensity))
      : cfg.weatherIntensity;
    effectiveCinemaLook = verseEnvActiveNow ? lastVerseEnv.env.cinemaLook : cfg.cinemaLook;
    if (lastVerseEnv.changed) {
      if (typeof syncVerseEnvUI === 'function') syncVerseEnvUI();
      if (typeof updateAmbientClockUI === 'function') { lastClockKey = ''; updateAmbientClockUI(); }
    }

    // Step Cinematic Track-Change Intro (coordinated dolly reveal + directional shutter sweep + opening credit card)
    const wasTrackIntroActive = lastTrackIntro && lastTrackIntro.active;
    lastTrackIntro = stepTrackIntro(trackIntroState, dt, {
      reducedMotion: prefersReducedMotion,
      holdProgress: holdState.active ? holdState.progress : 0
    });
    if (lastTrackIntro.active || wasTrackIntroActive) {
      if (typeof syncTrackIntroCardVisual === 'function') syncTrackIntroCardVisual(lastTrackIntro);
    }

    // Step Cinematic Character Switch Transition Engine (Main Room <-> Shiro / Cin / Rei & Direct Solo <-> Solo)
    if (soloState.pendingExit && !soloTransState.active) exitSoloCharacter();
    lastSoloTrans = stepSoloTransition(soloTransState, dt, { reducedMotion: prefersReducedMotion });
    if (lastSoloTrans.shouldSwap) {
      Object.assign(cameraMotionBlurState,createCameraMotionBlurState());
      soloState.displayChar = lastSoloTrans.toChar;
      syncSoloPillUI(lastSoloTrans.toChar);
    }
    const mainRoomTransZoom = !soloState.displayChar ? (lastSoloTrans.outZoom + lastSoloTrans.inBgZoom) : 0;
    const mainRoomTransPanX = !soloState.displayChar ? (lastSoloTrans.outPanX + lastSoloTrans.inCharSlideX * 0.5) : 0;
    const mainRoomTransPanY = !soloState.displayChar ? (lastSoloTrans.outPanY + lastSoloTrans.inCharLiftY * 0.5) : 0;
    const activeTransRoll = lastSoloTrans.swapped ? lastSoloTrans.inRoll : lastSoloTrans.outRoll;

    const shotMotion = advancePortraitShot(portraitShot, {
      mv:cfg.autoDirector&&cfg.cinemaMode?mv:null,
      char:soloState.displayChar, mode:cfg.shotMode, auto:cfg.autoCam && (cfg.cinemaShotMode==="auto" || !cfg.cinemaMode),
      expression:soloState.displayChar==='center'?1:soloState.displayChar==='left'?cfg.shiroAct:cfg.reiAct,
      reduced:prefersReducedMotion, playing:isAudioPlayingForLife,
      bpm:bpmSnap.bpm, confidence:bpmSnap.confidence, section:directorState.section,
      voice:audioState.vocalEnv*cfg.audio, high:audioState.highEnv*cfg.audio,
      kick:audioState.kickHit*cfg.audio, pan:audioState.stereoPan, lyric:!!lyricFrame,
      hold:Math.max(holdState.progress, lastSoloTrans.active
        ? (lastSoloTrans.swapped ? lastSoloTrans.veilAlpha : Math.min(1,lastSoloTrans.phase/.42))
        : 0)
    },dt);
    const punchTarget = holdState.active ? computeHoldIntroPhase(t - holdState.introStart).camPunch : 0;
    holdState.punch = (holdState.punch || 0) + (punchTarget - (holdState.punch || 0)) * (1 - Math.exp(-dt * 18));
    const holdIntroPunch = holdState.punch;
    const baseScale = Math.max(1.045, restBaseScale + holdCam.zoom + holdIntroPunch + lCamZoom + dropFx.camZoom + cineFx.zoom + lastTrackIntro.camZoomOffset + (lastVerseEnv ? lastVerseEnv.camZoomDrift : 0) + mainRoomTransZoom + shotMotion.zoom);
    const px = -mouse.x * 0.054 * P * (1.0 - holdState.progress * 0.45) + shakeX + dropFx.camOffX + lastTrackIntro.camPanX + mainRoomTransPanX;
    const py = mouse.y * 0.036 * P * (1.0 - holdState.progress * 0.45) + shakeY + dropFx.camOffY + mainRoomTransPanY
      - .047*roomLight*(1-holdState.progress);
    const rawCamRoll = (cfg.autoCam ? (Math.sin(t * 0.27 + 0.5) * 0.014 + Math.cos(t * 0.13) * 0.006) * autoDamp : 0)
      + (-mouse.x * 0.010 * P * (1.0 - holdState.progress * 0.5))
      + (fxKick * 0.008 * Math.sin(t * 4.2))
      + holdCam.roll
      + lCamRoll
      + dropFx.camRoll
      + cineFx.roll
      + lastTrackIntro.camRoll
      + activeTransRoll + shotMotion.roll;
    const camRoll = Math.max(-0.026, Math.min(0.026, rawCamRoll));
    lastCamRoll = camRoll;
    // Unified soft camera margin envelope keeps BG, FG props, and characters decelerating in lockstep on zoom-out
    const rollCos = Math.cos(camRoll);
    const rollSin = Math.abs(Math.sin(camRoll));
    const unifiedSafeX = Math.max(0.022, baseScale - (rollCos + rollSin / ASPECT + 0.018));
    const unifiedSafeY = Math.max(0.022, baseScale - (rollCos + rollSin * ASPECT + 0.018));
    const smoothFocusOffX = softClampSymmetric(holdCam.offX + cineFx.offX, unifiedSafeX * 0.96, 0.22);
    const smoothFocusOffY = softClampSymmetric(holdCam.offY + cineFx.offY, unifiedSafeY * 0.96, 0.22);
    const zScale = (depth) => baseScale + (depth - 0.65) * (camBreath * 1.15 + dollyKick * 0.90 + holdCam.zoom * 0.24 + lCamZoom * 0.50 + dropFx.camZoom * 0.55 + cineFx.zoom * 0.30 + lastTrackIntro.camZoomOffset * 0.35);
    const zOffX = (depth) => shotMotion.x * (.36+.68*depth) + px * depth + smoothFocusOffX * (0.86 + (depth - 0.75) * 0.14) + lCamX * (0.80 + (depth - 0.75) * 0.18);
    const zOffY = (depth) => shotMotion.y * (.36+.68*depth) + py * depth + smoothFocusOffY * (0.86 + (depth - 0.75) * 0.14) + lCamY * (0.80 + (depth - 0.75) * 0.18);
    lastCharCam.offX = zOffX(0.85);
    lastCharCam.offY = zOffY(0.85);
    lastCharCam.scale = zScale(0.85);

    const dropPostPreview = Math.min(1.25, Math.max(drop, directorState.dropShowMix * 0.85));
    lastMotionBlur = stepCameraMotionBlur(
      cameraMotionBlurState,
      {
        offX: lastCharCam.offX,
        offY: lastCharCam.offY,
        scale: lastCharCam.scale,
        roll: camRoll,
        kickHit: fxKick,
        dropIntensity: dropPostPreview,
        cutBreath: Math.max(cineFx.cutBreath, lastSoloTrans.veilAlpha * 0.35),
        introVelX: lastTrackIntro.blurVelX + lastSoloTrans.shutterBlurX,
        introVelZoom: lastTrackIntro.blurVelZoom + lastSoloTrans.shutterBlurZoom,
        cinemaPanSpeed: cineFx.panSpeed,
        cinemaDof: cineFx.dof
      },
      dt,
      {
        strength: cfg.fxMotionBlur,
        filtersMaster: cfg.filtersMaster,
        reducedMotion: prefersReducedMotion,
        holdProgress: holdState.progress
      }
    );
    lastCineParams = computeCinematicPipelineParams(cfg.fxCinematic, {
      filtersMaster: cfg.filtersMaster,
      nightFactor: smoothAtmos.nightFactor,
      drop: dropPostPreview,
      vocal: audioState.vocalEnv * cfg.audio,
      cutBreath: Math.max(cineFx.cutBreath, lastVerseEnv ? lastVerseEnv.transitionPulse * 0.45 : 0),
      holdProgress: holdState.progress,
      cinemaScope: cfg.cinemaScope,
      cinemaLook: effectiveCinemaLook || cfg.cinemaLook,
      reducedMotion: prefersReducedMotion
    });
    const pointerFreshForDof = ((performance.now() / 1000) - lastPointerMoveSec) < 4.5;
    lastOpticalDof = stepOpticalDofState(opticalDofState, dt, {
      filtersMaster: cfg.filtersMaster,
      fxDof: cfg.fxDof,
      mode: cfg.dofFocusMode,
      soloChar: soloState.displayChar,
      holdChar: holdState.lastChar,
      holdProgress: holdState.progress,
      cinemaShot: cineFx.shot,
      cinemaDof: cineFx.dof,
      rackFocus: lastCineParams.rackFocus || 0,
      drumMuteMix: directorState.drumMuteMix || 0,
      pointerFresh: pointerFreshForDof,
      hoverProp: pointerDofHover.prop,
      hoverChar: pointerDofHover.char,
      hoverWindow: pointerDofHover.win,
      reducedMotion: prefersReducedMotion,
      isSoftwareGl: IS_SOFTWARE_GL
    });
    if (vpNode) {
      vpNode.dataset.motionBlur = (cfg.filtersMaster ? Number(cfg.fxMotionBlur || 0) : 0).toFixed(2);
      vpNode.dataset.motionBlurMag = lastMotionBlur.mag.toFixed(3);
      vpNode.dataset.cinematic = (cfg.filtersMaster ? Number(cfg.fxCinematic || 0) : 0).toFixed(2);
      vpNode.dataset.cinemaLook = lastCineParams.lookId || 'anime';
      vpNode.dataset.cinemaBokeh = lastCineParams.bokehAlpha.toFixed(3);
      vpNode.dataset.cinemaShaft = lastCineParams.shaftAlpha.toFixed(3);
      vpNode.dataset.dofStrength = (lastOpticalDof.enabled ? Number(cfg.fxDof || 0) : 0).toFixed(2);
      vpNode.dataset.dofMode = lastOpticalDof.mode;
      vpNode.dataset.dofTier = lastOpticalDof.activeTier;
      vpNode.dataset.dofFocalZ = lastOpticalDof.focalZ.toFixed(3);
      vpNode.dataset.dofCocBg = lastOpticalDof.bg.coc.toFixed(3);
      vpNode.dataset.dofCocChars = Math.max(lastOpticalDof.left.coc, lastOpticalDof.center.coc, lastOpticalDof.right.coc).toFixed(3);
      vpNode.dataset.dofCocFg = lastOpticalDof.fgProp.coc.toFixed(3);
      vpNode.dataset.trackIntroActive = lastTrackIntro.active ? 'true' : 'false';
      vpNode.dataset.verseEnv = lastVerseEnv && lastVerseEnv.env ? lastVerseEnv.env.id : 'starlight_clear';
      vpNode.dataset.verseNumber = String(lastVerseEnv ? lastVerseEnv.verseNumber : 1);
      vpNode.dataset.verseActive = (cfg.verseEnv && lastVerseEnv && lastVerseEnv.active) ? 'true' : 'false';
      vpNode.dataset.fxPreset = activeFxPreset || 'night';
    }

    const useFbo = ensureSceneFbo(glCanvas.width, glCanvas.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, useFbo ? sceneFbo : null);
    gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    gl.useProgram(prog);
    gl.uniform1f(locRoll, camRoll);
    gl.enable(gl.BLEND);
    gl.clearColor(0.05, 0.04, 0.09, 1.0);
    gl.clearStencil(0);
    gl.stencilMask(0xFF);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    stencilPassActive = false;
    gl.disable(gl.STENCIL_TEST);

    const hRate = 1 - Math.exp(-dt * 11.0);
    for (const key of ['left', 'center', 'right']) {
      const target = effectiveFocusChar === key ? 1 : 0;
      hoverState.vals[key] += (target - hoverState.vals[key]) * hRate;
    }
    hoverState.any = Math.max(hoverState.vals.left, hoverState.vals.center, hoverState.vals.right);
    if (vpNode) {
      vpNode.dataset.hoverActive = hoverState.active || 'none';
      vpNode.dataset.hoverAny = hoverState.any.toFixed(3);
    }

    if (!holdState.active && badgeEl && badgeEl.classList.contains('visible')) {
      badgeEl.classList.remove('visible', 'intro-play');
    }

    // Smooth Solo Character Transition Envelope (driven by deterministic soloTransState choreography)
    const soloGoal = soloState.target ? 1.0 : 0.0;
    soloState.progress += (soloGoal - soloState.progress) * (1 - Math.exp(-dt * 6.2));
    if (soloState.progress < 0.002 && !soloState.target) soloState.progress = 0;
    if (soloState.progress > 0.998 && soloState.target) soloState.progress = 1;
    soloState.transitionFlash *= Math.exp(-dt * 6.5);
    if (soloState.transitionFlash < 0.002) soloState.transitionFlash = 0;
    if (!soloTransState.active) {
      soloState.displayChar = soloState.target;
    }
    if (vpNode) {
      vpNode.dataset.soloTransActive = lastSoloTrans.active ? 'true' : 'false';
      vpNode.dataset.soloTransPhase = lastSoloTrans.phase.toFixed(3);
      vpNode.dataset.soloTransTo = lastSoloTrans.meta ? lastSoloTrans.meta.id : 'room';
    }

    // Shared Living Room Atmosphere, Circadian Sky, Weather, 2.5D Rim Lighting, 3-Tier Depth Atmosphere, Social Bond & Cozy Ambient Soundscape
    // Runs identically for BOTH Main Room AND Dedicated Solo Character Scenes (Shiro, Cin, Rei)
    atmosClockAccum += dt;
    if (atmosClockAccum >= 0.5) {
      atmosClockAccum = 0;
      liveAtmosTarget = computeCircadianAtmosphere(getLocalHourFloat(), cfg.timeMode);
      if (typeof updateAmbientClockUI === 'function') updateAmbientClockUI();
    }
    effectiveAtmosTarget = blendAtmosphereWithVerse(liveAtmosTarget, lastVerseEnv) || liveAtmosTarget;
    const atmLerp = 1 - Math.exp(-dt * (verseEnvActiveNow ? 3.4 : 4.2));
    smoothAtmos.nightFactor += (effectiveAtmosTarget.nightFactor - smoothAtmos.nightFactor) * atmLerp;
    smoothAtmos.starVisibility += (effectiveAtmosTarget.starVisibility - smoothAtmos.starVisibility) * atmLerp;
    for (let ci = 0; ci < 3; ci++) {
      smoothAtmos.skyTint[ci] += (effectiveAtmosTarget.skyTint[ci] - smoothAtmos.skyTint[ci]) * atmLerp;
      smoothAtmos.rayTint[ci] += (effectiveAtmosTarget.rayTint[ci] - smoothAtmos.rayTint[ci]) * atmLerp;
      smoothAtmos.shadowTint[ci] += (effectiveAtmosTarget.shadowTint[ci] - smoothAtmos.shadowTint[ci]) * atmLerp;
      smoothAtmos.hiTint[ci] += (effectiveAtmosTarget.hiTint[ci] - smoothAtmos.hiTint[ci]) * atmLerp;
    }
    lastWeatherFx = stepWindowWeather(windowWeatherState, dt, {
      weatherMode: effectiveWeatherMode,
      intensity: effectiveWeatherIntensity,
      breezeX: roomBreeze.waveAt(0.82),
      bassEnv: bass,
      kickHit: fxKick,
      nightFactor: smoothAtmos.nightFactor,
      starVisibility: smoothAtmos.starVisibility,
      reducedMotion: prefersReducedMotion
    });
    smoothAtmos.weatherDim += (lastWeatherFx.weatherDim - smoothAtmos.weatherDim) * (1 - Math.exp(-dt * 4.5));
    lastSceneRim = computeSceneRimLights({
      filtersMaster: cfg.filtersMaster,
      fxRimLight: cfg.fxRimLight,
      glow: cfg.glow,
      nightFactor: smoothAtmos.nightFactor,
      rayTint: smoothAtmos.rayTint,
      skyTint: smoothAtmos.skyTint,
      lightningFlash: lastWeatherFx.lightningFlash || 0,
      bass,
      mid,
      vocal,
      high,
      kick: fxKick,
      drop,
      bgLyricDim,
      timeSec: t
    });
    lastDepthAtmos = stepDepthAtmosState(depthAtmosState, dt, {
      filtersMaster: cfg.filtersMaster,
      fxDepthAtmos: cfg.fxDepthAtmos,
      particles: cfg.particles,
      weatherMode: effectiveWeatherMode,
      weatherIntensity: effectiveWeatherIntensity,
      nightFactor: smoothAtmos.nightFactor,
      rayTint: smoothAtmos.rayTint,
      skyTint: smoothAtmos.skyTint,
      breezeX: roomBreeze.waveAt(0.55),
      bass,
      vocal,
      high,
      bgLyricDim,
      reducedMotion: prefersReducedMotion,
      isSoftwareGl: IS_SOFTWARE_GL
    });
    const cursor = pointerRecentlyActive && lastPointerMoveSec > 0 && mouse.overStage && !holdState.active
      ? pointerToCharUv(mouse.tx, mouse.ty) : null;
    advanceAurora(aurora, dt, {
      enabled: cfg.filtersMaster && !soloState.displayChar,
      amount: cfg.fxAurora, particles: cfg.particles,
      reduced: prefersReducedMotion, pointer: cursor,
      bass, kick: audioState.kickHit*A, air: high*.88+vocal*.38
    });
    if (vpNode) vpNode.dataset.aurora = aurora.mix.toFixed(2);
    gl.uniform4f(locAurora, aurora.mix, aurora.phase, aurora.bass, aurora.air);
    if (aurora.particles) {
      const [blue, amber] = aurora.flights;
      const wingPos = f => uvToScreen(f.u,f.v,lastCharCam.offX,lastCharCam.offY,lastCharCam.scale,1,1,false);
      gl.uniform4f(locWingLights, ...wingPos(blue), ...wingPos(amber));
    } else {
      gl.uniform4f(locWingLights, -50,-50,-50,-50);
    }
    if (lastDepthAtmos.enabled) {
      renderDepthAtmosTextures(depthAtmosState, lastDepthAtmos, t);
    }
    gl.uniform3f(locSkyTint, smoothAtmos.skyTint[0], smoothAtmos.skyTint[1], smoothAtmos.skyTint[2]);
    gl.uniform1f(locStarVis, smoothAtmos.starVisibility);

    const activePetLvl = (holdState.active && eyeLifeState[holdState.active]) ? eyeLifeState[holdState.active].petLevel : 0;
    const socialRes = stepCharacterSocialBond(socialBond, dt, {
      holdChar: holdState.active,
      petActive: activePetLvl > 0.15,
      vocalEnv: vocal,
      reducedMotion: prefersReducedMotion
    });
    lastAmbientMix = computeAmbientMixTargets(
      cfg,
      effectiveWeatherMode || cfg.weatherMode,
      effectiveWeatherIntensity ?? cfg.weatherIntensity,
      isAudioPlayingForLife ? (audioState.energy * A) : 0,
      socialRes.affectionMax,
      Boolean(holdState.active),
      audioEl.muted
    );
    ambientSoundEngine.update(lastAmbientMix, t);

    const activeMvFrame = (!hasCustomAudio && !(weMedia.active && !audioState.playing))
      ? mvFrame(activeBuiltinTrackId, audioEl.currentTime)
      : null;
    const dropEnergyShared = Math.min(1.5, Math.max(drop, directorState.dropShowMix * 0.85));
    const crtRes = computeAdaptiveDropCrt({
      filtersMaster: cfg.filtersMaster,
      fxDropCrt: cfg.fxDropCrt,
      mvKey: activeMvFrame ? activeMvFrame.key : 'calm',
      dropEnergy: dropEnergyShared,
      kick: fxKick,
      trackId: activeBuiltinTrackId,
      reducedMotion: prefersReducedMotion
    });
    lastVisualCraft.weatherMode = effectiveWeatherMode || cfg.weatherMode;
    lastVisualCraft.weatherIntensity = effectiveWeatherIntensity ?? cfg.weatherIntensity;
    lastVisualCraft.mouseX = mouse.x;
    lastVisualCraft.mouseY = mouse.y;
    lastVisualCraft.bass = bass;
    lastVisualCraft.mid = mid;
    lastVisualCraft.vocal = vocal;
    lastVisualCraft.high = high;
    lastVisualCraft.kick = fxKick;
    lastVisualCraft.dropEnergy = dropEnergyShared;
    lastVisualCraft.trackId = activeBuiltinTrackId;
    lastVisualCraft.soloChar = soloState.displayChar;
    lastVisualCraft.mvKey = activeMvFrame ? activeMvFrame.key : 'calm';
    lastVisualCraft.time = t;
    lastVisualCraft.crt = crtRes;

    const eyeAudioPulseShared = Math.min(1.5, sub * 0.38 + bass * 0.28 + fxKick * 0.42 + drop * 0.35 + directorState.dropShowMix * 0.30);
    const dropEyeDriveShared = dropFx.eyeGlowBoost * 0.62;
    if (vpNode) {
      vpNode.dataset.timePhase = effectiveAtmosTarget.phase;
      vpNode.dataset.weatherMode = effectiveWeatherMode;
      vpNode.dataset.rimStrength = (lastSceneRim.enabled ? Number(cfg.fxRimLight || 0) : 0).toFixed(2);
      vpNode.dataset.rimWin = lastSceneRim.winAmt.toFixed(3);
      vpNode.dataset.rimLap = lastSceneRim.lapAmt.toFixed(3);
      vpNode.dataset.rimHalo = lastSceneRim.haloAmt.toFixed(3);
      vpNode.dataset.depthAtmos = (lastDepthAtmos.enabled ? Number(cfg.fxDepthAtmos || 0) : 0).toFixed(2);
      vpNode.dataset.goboAmt = lastDepthAtmos.gobo.amt.toFixed(3);
      vpNode.dataset.goboCaustic = lastDepthAtmos.gobo.causticAmt.toFixed(3);
      vpNode.dataset.atmosParticles = String(lastDepthAtmos.totalActive);
      vpNode.dataset.affectionMax = socialRes.affectionMax.toFixed(3);
      vpNode.dataset.companionMood = lifeRes.mood;
      vpNode.dataset.ambientActive = lastAmbientMix.active ? 'true' : 'false';
      vpNode.dataset.sketchMix = (cfg.filtersMaster ? Math.max(0, Math.min(1, cfg.fxSketch || 0)) : 0).toFixed(2);
      const rainDbg = computeWindowRainRefraction(soloState.displayChar === 'left' ? 'solo_shiro_bg' : 'bg_room', {
        filtersMaster: cfg.filtersMaster,
        fxRainGlass: cfg.fxRainGlass,
        weatherMode: lastVisualCraft.weatherMode,
        weatherIntensity: lastVisualCraft.weatherIntensity,
        bass,
        reducedMotion: prefersReducedMotion
      });
      vpNode.dataset.rainGlass = (rainDbg.enabled ? rainDbg.str : 0).toFixed(3);
      vpNode.dataset.furSheen = (cfg.filtersMaster ? Number(cfg.fxFurSheen || 0) : 0).toFixed(2);
      vpNode.dataset.eyeCatch = (cfg.filtersMaster ? Number(cfg.fxEyeCatch || 0) : 0).toFixed(2);
      vpNode.dataset.lapBounce = (!soloState.displayChar && cfg.filtersMaster ? Number(cfg.fxLapBounce || 0) : 0).toFixed(2);
      vpNode.dataset.dropCrt = (crtRes.enabled ? crtRes.mix : 0).toFixed(3);
    }

    const computeSoloBgNeon = () => {
      const bgNeonPulse = Math.min(1.5, audioState.kickHit * 0.55 + bass * 0.35 + vocal * 0.25);
      return computeBgLyricNeonGlow(
        (activeLyricDepthSlot === 0 && lyricHasContent) ? bgLyricDim : 0,
        bgNeonPulse, drop, cfg.glow, cfg.nightTheme, activeBgLyricFx
      );
    };

    const soloPrepareLyrics = (bgSafe, charPlane, bgGlitchAmt, tNow) => {
      renderLyricTextureCanvas(effAudioTime, tNow, bgSafe.scale, lyricFrame);
      renderSubLyricTextureCanvas(lyricFrame, tNow, audioState.stereoPan);
      const canMask = (activeLyricDepthSlot === 0 && lyricHasContent && bgLyricDim > 0.01 && useFbo && fboHasStencil);
      if (canMask) {
        stencilPassActive = true;
        gl.enable(gl.STENCIL_TEST);
        gl.stencilMask(0x00);
        gl.stencilFunc(gl.ALWAYS, 0, 0xFF);
      }
      const bgNeon = computeSoloBgNeon();
      if (activeLyricDepthSlot === 0 && lyricHasContent) {
        drawLyricDepthLayer(bgSafe.offX, bgSafe.offY, bgSafe.scale, bgGlitchAmt * 0.28, tNow, 0.0, bgNeon.tint, false, bgNeon.bloomIntensity, bgNeon.coreBoost);
      }
      if (activeLyricDepthSlot === 1 && lyricHasContent) {
        drawLyricDepthLayer(charPlane.offX * 0.55, charPlane.offY * 0.55, Math.max(1.0, bgSafe.scale * 0.995), bgGlitchAmt * 0.16, tNow);
      }
      return bgNeon;
    };

    const soloFinishLyrics = (bgSafe, charPlane, bgNeon, bgGlitchAmt, tNow) => {
      // Keep close-up solo portraits 100% clean: giant Slot-0 lyrics stay purely behind the character
      // without drawing glowing stencil outlines across their face; Slots 2 & 3 + sub-lyrics draw cleanly in front
      // inside unobstructed left/lower-left scenic negative space so text is never hidden behind the character.
      if (stencilPassActive) {
        stencilPassActive = false;
        gl.disable(gl.STENCIL_TEST);
      }
      if ((activeLyricDepthSlot === 2 || activeLyricDepthSlot === 3) && lyricHasContent) {
        drawLyricDepthLayer(charPlane.offX * 0.86, charPlane.offY * 0.86, Math.max(1.0, charPlane.scale * 0.985), bgGlitchAmt * 0.12, tNow);
      }
      if (subLyricHasContent) {
        drawSubLyricDepthLayer(charPlane.offX * 0.86, charPlane.offY * 0.86, Math.max(1.0, charPlane.scale * 0.985), bgGlitchAmt * 0.08, tNow);
      }
    };

    const soloCinePanX = shotMotion.x + lCamX * 0.42 + cineFx.offX * 0.30;
    const soloCinePanY = shotMotion.y + lCamY * 0.42 + cineFx.offY * 0.30;
    const soloCineZoomAdd = shotMotion.zoom + softFloorZero(lCamZoom * 0.35 + dropFx.camZoom * 0.45 + cineFx.zoom * 0.25 + dollyKick * 0.35 + lastTrackIntro.camZoomOffset * 0.35 + (lastVerseEnv ? lastVerseEnv.camZoomDrift * 0.5 : 0), 0.014);
    const soloBgZoomAdd = shotMotion.zoom*.32 + softFloorZero(dropFx.camZoom * 0.24 + lastTrackIntro.camZoomOffset * 0.22 + (lastVerseEnv ? lastVerseEnv.camZoomDrift * 0.3 : 0), 0.012);

    const soloPulseDrive = soloState.displayChar === 'right'
      ? Math.max(soloReiFx.earPulse || 0, soloReiFx.tailPulse || 0, Math.abs(soloReiFx.chimeVel || 0) * 0.5)
      : (soloState.displayChar === 'left'
        ? Math.max(soloShiroFx.earPulse || 0, soloShiroFx.plushSquish || 0, soloShiroFx.clipPulse || 0)
        : (soloState.displayChar === 'center'
          ? Math.max(cinPoseState.ear_lKick || 0, cinPoseState.ear_rKick || 0, cinPoseState.wing_lKick || 0, cinPoseState.wing_rKick || 0, cinPoseState.plushKick || 0)
          : 0));
    lastSoloMicroLife = stepSoloPortraitMicroLife(soloMicroLifeState, {
      charKey: soloState.displayChar,
      pointerX: mouse.x,
      pointerY: mouse.y,
      holdPet: soloState.displayChar ? (holdState.active === soloState.displayChar ? holdState.progress : 0) : 0,
      pulse: soloPulseDrive,
      reducedMotion: prefersReducedMotion
    }, dt);

    if (soloState.displayChar === 'center' && SOLO_CHARACTER_SCENES.center.layers.every(d=>meshes[d.id]?.tex)) {
      const beat=Math.min(1,audioState.kickHit*A), voice=Math.min(1,vocal);
      const touch=holdState.vals.center||0;
      const pulse=Math.min(1,beat*.6+voice*.3+drop*.4);
      const worldOn=cfg.filtersMaster&&!prefersReducedMotion;
      const world=cinWorld(hasCustomAudio||usingWeForStruct?null:activeBuiltinTrackId,structCurSec,
        worldOn?mv:null,audioState.spec24,Math.max(beat,bass*.74),high,
        cfg.cinWeather==='auto'&&!mv?effectiveWeatherMode:cfg.cinWeather,effectiveWeatherIntensity);
      if(worldOn&&cfg.mvMode&&(hasCustomAudio||usingWeForStruct)){
        world.flare=Math.min(1,Math.max(drop,directorState.dropShowMix));
        world.age=effAudioTime;
      }
      const pose=cinPose(cinPoseState,t,dt,beat,voice,high,touch,
        mouse.x*.018+shotMotion.tilt+lastSoloMicroLife.headTilt,Hflow,prefersReducedMotion,B,world.flare, gust);
      const bgZoom = 1.054 + soloBgZoomAdd + lastSoloTrans.inBgZoom + lastSoloTrans.outZoom * 0.65;
      const charZoom = 1.046 + soloCineZoomAdd + lastSoloTrans.inCharZoom + lastSoloTrans.outZoom;
      const bg=clampLayerTransformForEdges([0,0,1,1],
        px*.2+soloCinePanX*.24+lastSoloTrans.outPanX*.45,
        py*.2+soloCinePanY*.3+lastSoloTrans.outPanY*.45,
        bgZoom,camRoll);
      const plane=computeSoloCharacterPlane([0,0,1,1],
        px*.55+soloCinePanX+lastSoloTrans.inCharSlideX+lastSoloTrans.outPanX-.28*soloCineZoomAdd,
        py*.5+soloCinePanY+lastSoloTrans.inCharLiftY+lastSoloTrans.outPanY,
        charZoom,camRoll);
      Object.assign(lastCharCam,{scale:plane.scale,offX:plane.offX,offY:plane.offY});
      const cEyeSolo = stepEyeLife('center', dt, mouse.x, mouse.y, touch, holdState.petDx, cfg.eyeLife, 0);
      const cBlinkSolo = combineBlinkAndExpression(
        stepBlinkCharacter('center', dt),
        Math.max(cEyeSolo.petClose, touch * 0.86, lifeRes.sleepyLid * 0.88),
        cEyeSolo.lidFollow
      );
      const cEyeGlowSolo = computeBgLyricEyeGlow(
        Math.max(bgLyricDim, dropEyeDriveShared) * (1.0 - touch * 0.5),
        cBlinkSolo.blinkAlpha,
        eyeAudioPulseShared,
        cfg.glow
      );
      liveEyeGlowState.center.auraAlpha = cEyeGlowSolo.auraAlpha;
      liveEyeGlowState.center.auraScale = cEyeGlowSolo.auraScale;
      liveEyeGlowState.center.eyes = SOLO_EYE_RIG.center.eyes.map(e => {
        const [eu, ev] = pose.point('head', e.cx, e.cy);
        return { u: eu, v: ev, r: e.rx };
      });
      lastVisualCraft.blink.center = cBlinkSolo.b;
      if (vpNode) vpNode.dataset.blinkCenter = cBlinkSolo.b.toFixed(2);
      const still=(u,v)=>[u,v];
      const bone=id=>(u,v)=>pose.point(id,u,v);
      const part=(id,fn,light,alpha=1,p=plane)=>updateMesh('solo_cin_'+id,fn,p.offX,p.offY,p.scale,light*cfg.glow,0,0,0,t,0,alpha);
      const refract=(u,v)=>[u+Math.sin(22*v-effAudioTime*6)*world.wave*.005*4*u*(1-u),v];
      part('bg',worldOn&&cfg.mvMode?refract:still,.09+voice*.18,1,bg);
      if(worldOn)cinWindowPass(bg,t,c=>{
        if(layerVisible.solo_cin_bg)cinSky(c,world,t,cfg.particles);
        if(cfg.mvMode&&cfg.lyricBehind&&lyricFrame&&!lyricFrame.isIdleDemo&&!lyricFrame.isShortBgMode&&cfg.showLyrics)
          cinRearType(c,lyricFrame.chunk,lyricFrame.adjT,cfg.wordAccent*lyricFrame.chunkAlpha);
        if(layerVisible.solo_cin_halo)cinAngel(c,world,t,pose,cfg.particles);
      });
      drawDepthAtmosPlane(0,bg.offX,bg.offY,bg.scale,t);
      const neon=soloPrepareLyrics(bg,plane,0,t);
      // Decorative Cin neon signature stays permanently visible with gentle glow breathing regardless of lyrics
      const cSigAlpha = Math.min(1.0, 0.86 + Math.sin(t * 2.1) * 0.10 + high * 0.10 + pulse * 0.12);
      part('signature',still,.36+high*.40+pulse*.24,cSigAlpha,bg);
      part('wing_l',bone('wing_l'),.1+high*.22);
      part('wing_r',bone('wing_r'),.1+high*.22);
      part('wings_hair',bone('wings_hair'),.1+high*.22);
      part('halo',bone('halo'),.42+.88*pulse);
      part('body',bone('body'),.12+beat*.08);
      part('ear_l',bone('ear_l'),.11+voice*.13);
      part('ear_r',bone('ear_r'),.11+voice*.13);
      part('head',(u,v)=>{
        const [nu,nv]=deformEyeSocketNarrowing(u,v,SOLO_EYE_RIG.center,cBlinkSolo.headNarrow);
        return pose.point('head',nu,nv);
      },.11+voice*.13);
      if(worldOn){
        const details={...plane,scale:plane.scale+hoverState.vals.center*.012+touch*.022};
        cinDetailPass(details,t,c=>cinDetails(c,world,pose,cBlinkSolo.blinkAlpha,
          mouse.x*.72+plane.offX,mouse.y*.72-plane.offY,
          cfg.eyeLife&&layerVisible.solo_cin_head,layerVisible.solo_cin_body));
      }
      part('blink',bone('blink'),.11+voice*.13,cBlinkSolo.blinkAlpha);
      part('bangs',bone('bangs'),.11+.13*voice);
      drawDepthAtmosPlane(1,plane.offX,plane.offY,plane.scale,t);
      part('plush',bone('plush'),.11+pose.hug*.32);
      part('x_glitch',still,.15+.4*pulse,.48+.52*pulse,bg);
      soloFinishLyrics(bg,plane,neon,0,t);
      drawDepthAtmosPlane(2,plane.offX,plane.offY,plane.scale,t);
    } else if (soloState.displayChar === 'right' && meshes.solo_rei_bg && meshes.solo_rei_bg.tex) {
      // =====================================================================
      // DEDICATED SOLO CHARACTER SCENE: REI (9-Layer Deluxe Live2D Rig)
      // Full Main-Room Parity: 2.5D Rim Lighting + Gobo + 3-Tier Depth Atmos
      // + BPM Stereo Groove + Eye-Socket Narrowing + Elastic Fox Tail Whip-Lag
      // =====================================================================
      const BF = cfg.bgFg;
      if (audioState.kickHit > 0.01 && BF > 0.01) {
        springs.bgPulse.impulse(0.34 * audioState.kickHit * A * BF * P_M);
      }
      const bgPulse = springs.bgPulse.step((audioState.energy * 0.26 + drop * 0.18) * BF, dt);
      const bgGlitchAmt = audioState.bgGlitch * Math.min(1.4, BF);
      const settleZoom = 1.0 + Math.max(0, 1.0 - soloState.progress) * 0.065;
      const holdPet = holdState.vals.right || 0;

      // Step Rei living eye life, narrow-first blink & Slot-0/Drop glowing eye aura
      const rEye = stepEyeLife('right', dt, mouse.x, mouse.y, holdPet, holdState.petDx, cfg.eyeLife, 0);
      const rBlink = combineBlinkAndExpression(
        stepBlinkCharacter('right', dt),
        Math.max(rEye.petClose, holdPet * 0.82, lifeRes.sleepyLid * 0.88),
        rEye.lidFollow
      );
      soloReiFx.lastIrisAlpha = rBlink.irisAlpha;
      const rEyeGlow = computeBgLyricEyeGlow(Math.max(bgLyricDim, dropEyeDriveShared) * (1.0 - holdPet * 0.5), rBlink.blinkAlpha, eyeAudioPulseShared, cfg.glow);
      liveEyeGlowState.right.auraAlpha = rEyeGlow.auraAlpha;
      liveEyeGlowState.right.auraScale = rEyeGlow.auraScale;
      lastVisualCraft.blink.right = rBlink.b;
      if (vpNode) {
        vpNode.dataset.blinkRight = rBlink.b.toFixed(3);
        vpNode.dataset.eyeGlow = rEyeGlow.shaderGlow.toFixed(3);
      }

      // Step Rei interactive springs (wind chime pendulum, ears, tail, moonlight mode)
      soloReiFx.moonMix += ((soloReiFx.moonBoost ? 1.0 : 0.0) - soloReiFx.moonMix) * (1 - Math.exp(-dt * 5.8));
      soloReiFx.earPulse *= Math.exp(-dt * 3.8);
      soloReiFx.tailPulse *= Math.exp(-dt * 3.0);
      soloReiFx.sigPulse *= Math.exp(-dt * 3.5);
      // Damped harmonic pendulum for glass wind chime (furin) coupled to Unified Room Breeze
      const breezeTarget = gust * .063 + shotMotion.wind + Math.sin(t * 1.15) * 0.052 + Math.sin(t * 2.35) * 0.018 + roomBreeze.waveAt(0.86) * 0.045 + vocal * 0.035;
      const chimeAcc = -28.0 * (soloReiFx.chimeAngle - breezeTarget) - 2.6 * soloReiFx.chimeVel;
      soloReiFx.chimeVel += chimeAcc * dt;
      soloReiFx.chimeAngle += soloReiFx.chimeVel * dt;
      const mb = soloReiFx.moonMix;

      const trBgZoom = 1.0 + lastSoloTrans.inBgZoom + lastSoloTrans.outZoom * 0.55;
      const trCharZoom = 1.0 + lastSoloTrans.inCharZoom + lastSoloTrans.outZoom;
      const trPanX = lastSoloTrans.inCharSlideX + lastSoloTrans.outPanX;
      const trPanY = lastSoloTrans.inCharLiftY + lastSoloTrans.outPanY;

      // Edge-Safe Cinematic Environmental Planes + Unified Edge-Safe Character Plane (with smooth character-switch arrival & departure motion!)
      const rBgSafe = clampLayerTransformForEdges([0, 0, 1, 1], px * 0.18 + soloCinePanX * 0.25 + trPanX * 0.32, py * 0.18 + soloCinePanY * 0.25 + trPanY * 0.25, (1.058 + camBreath * 0.22 + Math.max(0, bgPulse * 0.016) + soloBgZoomAdd) * trBgZoom, camRoll);
      const rChimeSafe = clampLayerTransformForEdges(meshes.solo_rei_chime.def.box, px * 0.28 + soloCinePanX * 0.35 + trPanX * 0.45, py * 0.24 + soloCinePanY * 0.35 + trPanY * 0.35, (1.060 + camBreath * 0.24 + soloBgZoomAdd * 0.85) * trBgZoom, camRoll);
      const rCharPlane = computeSoloCharacterPlane([0.0175, 0.0, 1.0, 1.0], px * 0.72 + soloCinePanX + trPanX, py * 0.62 + soloCinePanY + trPanY, (1.068 + camBreath * 0.38 + holdPet * 0.026 + soloCineZoomAdd) * trCharZoom, camRoll);
      const rFgSafe = clampLayerTransformForEdges(meshes.solo_rei_fg_blossoms.def.box, px * 1.08 + soloCinePanX * 1.15 + trPanX * 1.22, py * 0.92 + soloCinePanY * 1.15 + trPanY * 1.10, (1.074 + camBreath * 0.44 + soloCineZoomAdd * 1.15) * trCharZoom, camRoll);

      const sBreath = (Math.sin(t * 1.08) * 0.0044 + Math.sin(t * 0.48) * 0.0018) * B;
      // Head rests gently on chin-hand pivot (0.615, 0.560) — synced with BPM groove & spring tilt
      const rHeadRotSolo = (rHeadRot * 0.95 + Math.sin(t * 0.64) * 0.008 + px * 0.036 + sgR.headRot * 1.10 + shotMotion.tilt + lastSoloMicroLife.headTilt) * (0.65 + cfg.spring * 0.35);
      const rHeadShiftX = px * 0.0018 + Math.sin(t * 0.58) * 0.0012;
      const rHeadShiftY = shotMotion.nod + py * 0.0014 - sBreath * 1.18 + lifeRes.sleepyNod * 0.55 + Math.abs(sgR.headRot || 0) * 0.06 + lastSoloMicroLife.headNod;
      const rEarLSolo = Math.sin(t * 1.75) * 0.018 + rEarL * 0.46 + Math.max(0, high * 0.022) + soloReiFx.earPulse * 0.065 + holdPet * 0.024 + lastSoloMicroLife.earJoy;
      const rEarRSolo = shotMotion.ear + Math.cos(t * 1.55 + 0.7) * 0.016 - rEarR * 0.46 + Math.max(0, high * 0.020) + soloReiFx.earPulse * 0.055 + holdPet * 0.022 + lastSoloMicroLife.earJoy;
      const rHairWave = (0.65 + cfg.hair * 0.55) * (1 + .38*gust);
      const rBangsSp = springs.rBangs.step((roomBreeze.waveAt(0.68) * 0.0015 - rHeadRotSolo * 0.038 + holdPet * holdState.petDx * 0.0042 - mouse.x * 0.0007) * Hflow, dt);
      const rTailLag = Math.max(-0.08, Math.min(0.08, -springs.rTail.v * 0.024));
      const reiBgNeonPre = computeSoloBgNeon();

      // 1. PLANE 0 (FAR BG): Moonlit Shoji Window, Clouds & Echo Portrait with Live Drop/Lyric Backlight
      updateMesh('solo_rei_bg', (u, v) => [u, v], rBgSafe.offX, rBgSafe.offY, rBgSafe.scale, (high * 0.16 + bass * 0.10 + mb * 0.24) * cfg.glow, 0, 0, bgGlitchAmt * 0.22, t, Math.max(0, bgPulse * 0.38) + reiBgNeonPre.roomBacklight + dropFx.roomBacklightBoost);

      // 2. Glowing "Rei..." Signature on BG Plane
      const rSigAlpha = 0.76 + Math.sin(t * 2.2) * 0.14 + Math.min(0.28, vocal * 0.28 + soloReiFx.sigPulse * 0.48 + mb * 0.20);
      updateMesh('solo_rei_signature', (u, v) => [u, v], rBgSafe.offX, rBgSafe.offY, rBgSafe.scale, (0.42 + high * 0.55 + vocal * 0.40 + soloReiFx.sigPulse * 1.05 + mb * 0.35) * cfg.glow, 0, 0, 0, t, 0, Math.min(1.0, rSigAlpha));

      // 3. PLANE 1 (WINDOW): Hanging Glass Wind Chime (Furin) with Real Pendulum & Strip Flutter
      updateMesh('solo_rei_chime', (u, v) => {
        const [ru, rv] = rotPoint(u, v, 0.868, 0.0, soloReiFx.chimeAngle);
        const stripW = smoothstep(0.18, 0.31, v);
        const flutter = (Math.sin(t * 3.4 + v * 18.0) * (0.0035 + Math.abs(soloReiFx.chimeVel) * 0.008) + roomBreeze.waveAt(0.86) * 0.0028) * stripW;
        return [ru + flutter, rv];
      }, rChimeSafe.offX, rChimeSafe.offY, rChimeSafe.scale, (0.28 + high * 0.48 + vocal * 0.35 + Math.abs(soloReiFx.chimeVel) * 0.55 + mb * 0.32) * cfg.glow, 0, 0, 0, t, 0);

      // Depth-Interleaved Atmosphere Tier 0 (BACK: Volumetric Window God-Rays & Far Motes strictly BEHIND Rei!)
      drawDepthAtmosPlane(0, zOffX(0.42), zOffY(0.42), zScale(0.42), t);

      // Depth-interleaved Back/Mid Lyrics strictly BEHIND Rei
      const reiBgNeon = soloPrepareLyrics(rBgSafe, rCharPlane, bgGlitchAmt, t);

      // 4. PLANE 2 (MID-BACK): Fluffy Fox Tail (Elastic Whip-Lag + BPM Groove), Flowing Back Hair & Crimson Ribbons
      updateMesh('solo_rei_backhair', (u, v) => {
        const pinB = 1.0 - smoothstep(0.95, 1.0, v);
        const pinR = 1.0 - smoothstep(0.96, 1.0, u);
        let cu = u, cv = v - sBreath * (0.78 * pinB);
        const tailW = (1.0 - smoothstep(0.18, 0.42, u)) * smoothstep(0.58, 0.85, v) * pinB;
        if (tailW > 0.01) {
          const tailSway = (shotMotion.tail + Math.sin(t * 1.45) * 0.024 + rTail * 0.38 + rTailLag + soloReiFx.tailPulse * 0.085) * tailW;
          const [tu, tv] = rotPoint(cu, cv, 0.34, 0.86, tailSway);
          cu = tu; cv = tv - Math.sin(t * 2.2 + u * 12.0) * 0.003 * tailW;
        }
        const tipW = smoothstep(0.38, 0.94, v) * pinR * pinB;
        const breezeH = roomBreeze.waveAt(u) * 0.0044;
        cu += (breezeH + Math.sin(t * 1.65 + v * 10.0 + u * 5.0) * 0.0062 + Math.cos(t * 2.7 - v * 15.0) * 0.0022) * tipW * rHairWave;
        cv += Math.cos(t * 1.35 + u * 9.0) * 0.0024 * tipW * rHairWave;
        return [cu, cv];
      }, rCharPlane.offX, rCharPlane.offY, rCharPlane.scale, (high * 0.15 + vocal * 0.14 + mb * 0.16) * cfg.glow, 0, 0, 0, t, 0);

      // 5. PLANE 3 (MID-FRONT BODY): Ribcage Breathing + Collar-Follow Tilt + Kimono Sleeve & Ribbons
      updateMesh('solo_rei_body', (u, v) => {
        const pinB = 1.0 - smoothstep(0.95, 1.0, v);
        const torsoW = smoothstep(0.96, 0.56, v) * pinB;
        const collarW = smoothstep(0.76, 0.54, v) * pinB;
        const ribW = Math.exp(-(((u - 0.44) / 0.10) ** 2 + ((v - 0.75) / 0.08) ** 2));
        const ribWave = (1 + gust * .6) * (Math.sin(t * 2.6 + u * 16.0) * 0.0045 + roomBreeze.waveAt(u) * 0.0028) * ribW;
        const bu = u + (u - 0.615) * sBreath * 1.65 * torsoW + ribWave;
        const bv = v - sBreath * (1.20 * pinB) + ribWave * 0.45;
        return rotPoint(bu, bv, 0.615, 0.560, rHeadRotSolo * 0.20 * collarW);
      }, rCharPlane.offX, rCharPlane.offY, rCharPlane.scale, (high * 0.12 + bass * 0.08) * cfg.glow, 0, 0, 0, t, 0);

      // 6. PLANE 4 (HERO HEAD): Chin-Hand Pivoted Head + Eye-Socket Narrowing + Attentive Fox Ears
      const deformSoloReiHead = (u, v) => {
        const pinR = 1.0 - smoothstep(0.95, 1.0, u);
        let [cu, cv] = rotPoint(u, v, 0.615, 0.560, rHeadRotSolo);
        cu += rHeadShiftX;
        cv += rHeadShiftY;

        const earLW = Math.exp(-(((u - 0.34) / 0.14) ** 2 + ((v - 0.45) / 0.13) ** 2));
        if (earLW > 0.01) {
          const [eu, ev] = rotPoint(cu, cv, 0.495, 0.365, rEarLSolo * earLW);
          cu = eu; cv = ev;
        }
        const earRW = Math.exp(-(((u - 0.61) / 0.10) ** 2 + ((v - 0.10) / 0.12) ** 2));
        if (earRW > 0.01) {
          const [eu, ev] = rotPoint(cu, cv, 0.625, 0.225, -rEarRSolo * earRW);
          cu = eu; cv = ev;
        }
        const tendrilW = smoothstep(0.59, 0.90, v) * pinR;
        if (tendrilW > 0.01) {
          cu += (roomBreeze.waveAt(u) * 0.0028 + Math.sin(t * 2.0 + v * 13.0 + u * 6.0) * 0.0056) * tendrilW * rHairWave;
        }
        return [cu, cv];
      };

      soloReiFx.liveEyes = [deformSoloReiHead(0.592, 0.505), deformSoloReiHead(0.682, 0.435)];

      updateMesh('solo_rei_head', (u, v) => {
        const [eu, ev] = deformEyeSocketNarrowing(u, v, SOLO_EYE_RIG.right, Math.min(1.0, rBlink.headNarrow * 0.72 + lastSoloMicroLife.eyeWarmth));
        return deformSoloReiHead(eu, ev);
      }, rCharPlane.offX, rCharPlane.offY, rCharPlane.scale, (high * 0.16 + vocal * 0.14 + holdPet * 0.20 + mb * 0.18) * cfg.glow, 0, 0, 0, t, 0);

      // 7. Peeled Closed Eyelids (100% pixel-locked & tone-matched to Head, UNDER bangs!)
      updateMesh('solo_rei_blink', deformSoloReiHead, rCharPlane.offX, rCharPlane.offY, rCharPlane.scale, (high * 0.16 + vocal * 0.14 + holdPet * 0.20 + mb * 0.18) * cfg.glow, 0, 0, 0, t, 0, rBlink.blinkAlpha);

      // 8. Front Bangs & Silver Cross Clip (2nd-Order Spring Physics IN FRONT OF eyes & blink!)
      updateMesh('solo_rei_bangs', (u, v) => {
        const tipW = smoothstep(0.28, 0.58, v) * rBlink.bangsHold;
        const ripple = (Math.sin(t * 2.1 + u * 20.0) * 0.0024 + Math.cos(t * 3.2 - u * 28.0) * 0.0009) * rHairWave;
        const sway = (rBangsSp * 1.5 + ripple) * tipW;
        return deformSoloReiHead(u + sway, v + Math.abs(sway) * 0.20);
      }, rCharPlane.offX, rCharPlane.offY, rCharPlane.scale, (high * 0.16 + vocal * 0.12 + holdPet * 0.18) * cfg.glow, 0, 0, 0, t, 0);

      // Depth-Interleaved Atmosphere Tier 1 (MID: Floating Moonlit Motes/Petals between Rei & Foreground Blossoms)
      drawDepthAtmosPlane(1, zOffX(0.86), zOffY(0.86), zScale(0.86), t);

      // Occluded Slot 0 Neon Rim + Slot 3 Front Lyrics (drawn before closest foreground bokeh branches!)
      soloFinishLyrics(rBgSafe, rCharPlane, reiBgNeon, bgGlitchAmt, t);

      // 9. PLANE 5 (CLOSEST FOREGROUND): Soft-Bokeh Lavender Blossom Branches & Butterflies (L/R/B edge-pinned!)
      updateMesh('solo_rei_fg_blossoms', (u, v) => {
        const pinB = 1.0 - smoothstep(0.94, 1.0, v);
        const pinL = smoothstep(0.0, 0.05, u);
        const pinR = 1.0 - smoothstep(0.95, 1.0, u);
        const pinAll = pinB * pinL * pinR;
        const breeze = (Math.sin(t * 1.45 + u * 6.0) * 0.0045 + roomBreeze.waveAt(u) * 0.0036) * pinAll;
        return [u + breeze, v + Math.cos(t * 1.2 + u * 5.0) * 0.0025 * pinAll];
      }, rFgSafe.offX, rFgSafe.offY, rFgSafe.scale, (0.18 + high * 0.28 + vocal * 0.22 + mb * 0.30) * cfg.glow, 0, 0, 0, t, 0);

      drawDepthAtmosPlane(2, zOffX(1.14), zOffY(1.14), zScale(1.14), t);
    } else if (soloState.displayChar === 'left' && meshes.solo_shiro_bg && meshes.solo_shiro_bg.tex) {
      // =====================================================================
      // DEDICATED SOLO CHARACTER SCENE: SHIRO (11-Layer Deluxe Live2D Rig)
      // Full Main-Room Parity: 2.5D Left-Window/Lantern Rim + Gobo + 3-Tier Atmos
      // + BPM Stereo Groove + Eye-Socket Narrowing + Marshmallow Plush Squish
      // =====================================================================
      const BF = cfg.bgFg;
      if (audioState.kickHit > 0.01 && BF > 0.01) {
        springs.bgPulse.impulse(0.32 * audioState.kickHit * A * BF * P_M);
      }
      const bgPulse = springs.bgPulse.step((audioState.energy * 0.22 + drop * 0.16) * BF, dt);
      const bgGlitchAmt = audioState.bgGlitch * Math.min(1.2, BF);
      const settleZoom = 1.0 + Math.max(0, 1.0 - soloState.progress) * 0.065;
      const holdPet = holdState.vals.left || 0;

      // Step Shiro living eye life, narrow-first blink & Slot-0/Drop glowing eye aura
      const sEye = stepEyeLife('left', dt, mouse.x, mouse.y, holdPet, holdState.petDx, cfg.eyeLife, 0);
      const sBlink = combineBlinkAndExpression(
        stepBlinkCharacter('left', dt),
        Math.max(sEye.petClose, holdPet * 0.84, lifeRes.sleepyLid * 0.90),
        sEye.lidFollow
      );
      soloShiroFx.lastIrisAlpha = sBlink.irisAlpha;
      const sEyeGlow = computeBgLyricEyeGlow(Math.max(bgLyricDim, dropEyeDriveShared) * (1.0 - holdPet * 0.5), sBlink.blinkAlpha, eyeAudioPulseShared, cfg.glow);
      liveEyeGlowState.left.auraAlpha = sEyeGlow.auraAlpha;
      liveEyeGlowState.left.auraScale = sEyeGlow.auraScale;
      lastVisualCraft.blink.left = sBlink.b;
      if (vpNode) {
        vpNode.dataset.blinkLeft = sBlink.b.toFixed(3);
        vpNode.dataset.eyeGlow = sEyeGlow.shaderGlow.toFixed(3);
      }

      // Step Shiro interactive springs (lantern, independent lop ears, plushie, clips, starlight)
      soloShiroFx.starlightMix += ((soloShiroFx.starlightBoost ? 1.0 : 0.0) - soloShiroFx.starlightMix) * (1 - Math.exp(-dt * 5.2));
      soloShiroFx.plushSquish *= Math.exp(-dt * 4.5);
      soloShiroFx.earPulse *= Math.exp(-dt * 3.8);
      soloShiroFx.clipPulse *= Math.exp(-dt * 3.6);
      soloShiroFx.catPulse *= Math.exp(-dt * 3.4);
      soloShiroFx.photoPulse *= Math.exp(-dt * 3.4);

      // Damped harmonic pendulum for hanging vintage star lantern coupled to Unified Room Breeze
      const lanternBreeze = gust * .035 + shotMotion.wind + Math.sin(t * 0.95) * 0.036 + Math.sin(t * 1.95) * 0.012 + roomBreeze.waveAt(0.14) * 0.032 + vocal * 0.022;
      const lanternAcc = -18.5 * (soloShiroFx.lanternAngle - lanternBreeze) - 2.3 * soloShiroFx.lanternVel;
      soloShiroFx.lanternVel += lanternAcc * dt;
      soloShiroFx.lanternAngle += soloShiroFx.lanternVel * dt;

      // Independent damped harmonic springs for Left & Right Fluffy Lop Bunny Ears (with BPM groove & companion ear twitch!)
      const earLTarget = shotMotion.ear + Math.sin(t * 1.35) * 0.026 + lEarL * 0.42 + Math.max(0, high * 0.024) + holdPet * 0.042 + lastSoloMicroLife.earJoy - px * 0.024;
      const earRTarget = -Math.cos(t * 1.22 + 0.5) * 0.024 + lEarR * 0.42 - Math.max(0, high * 0.022) - holdPet * 0.040 - lastSoloMicroLife.earJoy - px * 0.024;
      soloShiroFx.earLVel += (-34.0 * (soloShiroFx.earLAngle - earLTarget) - 4.4 * soloShiroFx.earLVel) * dt;
      soloShiroFx.earLAngle += soloShiroFx.earLVel * dt;
      soloShiroFx.earRVel += (-34.0 * (soloShiroFx.earRAngle - earRTarget) - 4.4 * soloShiroFx.earRVel) * dt;
      soloShiroFx.earRAngle += soloShiroFx.earRVel * dt;
      const sb = soloShiroFx.starlightMix;

      const trBgZoom = 1.0 + lastSoloTrans.inBgZoom + lastSoloTrans.outZoom * 0.55;
      const trCharZoom = 1.0 + lastSoloTrans.inCharZoom + lastSoloTrans.outZoom;
      const trPanX = lastSoloTrans.inCharSlideX + lastSoloTrans.outPanX;
      const trPanY = lastSoloTrans.inCharLiftY + lastSoloTrans.outPanY;

      // Edge-Safe Cinematic Environmental Planes + Unified Edge-Safe Character Plane (with smooth character-switch arrival & departure motion!)
      const sBgSafe = clampLayerTransformForEdges([0, 0, 1, 1], px * 0.18 + soloCinePanX * 0.25 + trPanX * 0.32, py * 0.18 + soloCinePanY * 0.25 + trPanY * 0.25, (1.058 + camBreath * 0.22 + Math.max(0, bgPulse * 0.015) + soloBgZoomAdd) * trBgZoom, camRoll);
      const sVineSafe = clampLayerTransformForEdges(meshes.solo_shiro_fg_leaves.def.box, px * 0.28 + soloCinePanX * 0.35 + trPanX * 0.42, py * 0.24 + soloCinePanY * 0.35 + trPanY * 0.35, (1.060 + camBreath * 0.24 + soloBgZoomAdd * 0.85) * trBgZoom, camRoll);
      const sLanternSafe = clampLayerTransformForEdges(meshes.solo_shiro_lantern.def.box, px * 0.34 + soloCinePanX * 0.40 + trPanX * 0.50, py * 0.28 + soloCinePanY * 0.40 + trPanY * 0.40, (1.062 + camBreath * 0.25 + soloBgZoomAdd * 0.90) * trBgZoom, camRoll);
      const sCharPlane = computeSoloCharacterPlane([0.06375, 0.0, 0.93563, 1.0], px * 0.72 + soloCinePanX + trPanX, py * 0.62 + soloCinePanY + trPanY, (1.068 + camBreath * 0.38 + holdPet * 0.026 + soloCineZoomAdd) * trCharZoom, camRoll);

      const sBreath = (Math.sin(t * 1.02) * 0.0046 + Math.sin(t * 0.45) * 0.0018) * B;
      const sqWave = shotMotion.hug + Math.sin(soloShiroFx.plushSquish * Math.PI * 2.5) * soloShiroFx.plushSquish + plushSqV * 0.45;
      const sPlushChinFollow = sqWave * 0.010;
      // Head rests sleepily on bandaged arms pivot (0.625, 0.545) — coupled softly to BPM groove, spring tilt & plush squish
      const sHeadRot = (lHeadRot * 0.95 + Math.sin(t * 0.58) * 0.008 + px * 0.036 + sgL.headRot * 1.10 + shotMotion.tilt + lastSoloMicroLife.headTilt) * (0.65 + cfg.spring * 0.35);
      const sHeadShiftX = px * 0.0024 + Math.sin(t * 0.52) * 0.0012;
      const sHeadShiftY = shotMotion.nod + py * 0.0020 - sBreath * 1.28 + sPlushChinFollow + lifeRes.sleepyNod * 0.55 + Math.abs(sgL.headRot || 0) * 0.06 + lastSoloMicroLife.headNod;
      const sHairWave = (0.65 + cfg.hair * 0.55) * (1 + .26*gust);
      const lBangsSp = springs.lBangs.step((roomBreeze.waveAt(0.62) * 0.0014 - sHeadRot * 0.036 + holdPet * holdState.petDx * 0.0042 - mouse.x * 0.0007) * Hflow, dt);
      const shiroBgNeonPre = computeSoloBgNeon();

      // 1. PLANE 0 (FAR BG): Clean Pastel Rainy Bedroom with Live Drop/Lyric Backlight
      updateMesh('solo_shiro_bg', (u, v) => [u, v], sBgSafe.offX, sBgSafe.offY, sBgSafe.scale, (high * 0.12 + bass * 0.10 + sb * 0.24 + soloShiroFx.photoPulse * 0.24) * cfg.glow, 0, 0, bgGlitchAmt * 0.16, t, Math.max(0, bgPulse * 0.32) + shiroBgNeonPre.roomBacklight + dropFx.roomBacklightBoost);

      // 2. Pixel-Locked Glowing Pixel Cat & Outline Stars on BG Plane
      const catAlpha = 0.72 + Math.sin(t * 2.4) * 0.16 + Math.min(0.30, vocal * 0.28 + soloShiroFx.catPulse * 0.48 + sb * 0.26);
      updateMesh('solo_shiro_window_cat', (u, v) => [u, v], sBgSafe.offX, sBgSafe.offY, sBgSafe.scale, (0.40 + high * 0.50 + vocal * 0.38 + soloShiroFx.catPulse * 1.05 + sb * 0.42) * cfg.glow, 0, 0, 0, t, 0, Math.min(1.0, catAlpha));

      // 3. PLANE 1A (WINDOW FRAME): Hanging Lavender-Purple Vine Leaves Swaying with Room Breeze
      updateMesh('solo_shiro_fg_leaves', (u, v) => {
        const pinTop = smoothstep(0.02, 0.42, v);
        const pinLeft = smoothstep(0.01, 0.08, u);
        const sway = (Math.sin(t * 1.35 + u * 8.0 + v * 4.0) * 0.0052 + Math.cos(t * 2.2 - v * 9.0) * 0.0018 + roomBreeze.waveAt(u) * 0.0042) * pinTop * pinLeft;
        return [u + sway, v + Math.abs(sway) * 0.22];
      }, sVineSafe.offX, sVineSafe.offY, sVineSafe.scale, (high * 0.10 + sb * 0.14) * cfg.glow, 0, 0, 0, t, 0);

      // 4. PLANE 1B (WINDOW): Hanging Vintage Star Lantern with Real Pendulum Swing
      updateMesh('solo_shiro_lantern', (u, v) => {
        return rotPoint(u, v, 0.140, 0.0, soloShiroFx.lanternAngle);
      }, sLanternSafe.offX, sLanternSafe.offY, sLanternSafe.scale, (0.32 + high * 0.36 + vocal * 0.34 + Math.abs(soloShiroFx.lanternVel) * 0.48 + sb * 0.52) * cfg.glow, 0, 0, 0, t, 0);

      // Depth-Interleaved Atmosphere Tier 0 (BACK: Volumetric Window God-Rays & Far Motes strictly BEHIND Shiro!)
      drawDepthAtmosPlane(0, zOffX(0.42), zOffY(0.42), zScale(0.42), t);

      // Depth-interleaved Back/Mid Lyrics strictly BEHIND Shiro
      const shiroBgNeon = soloPrepareLyrics(sBgSafe, sCharPlane, bgGlitchAmt, t);

      // 5. PLANE 2 (MID-FRONT BODY): Oversized Pink Hoodie with Ribcage Breathing & Collar-Follow Tilt
      updateMesh('solo_shiro_body', (u, v) => {
        const pinB = 1.0 - smoothstep(0.95, 1.0, v);
        const pinEdges = (1.0 - smoothstep(0.96, 1.0, u)) * smoothstep(0.0, 0.04, u);
        const torsoW = smoothstep(0.96, 0.56, v) * pinB;
        const collarW = smoothstep(0.76, 0.54, v) * pinB;
        const bu = u + (Math.sin(t * 1.02) * 0.0012 + gust * .0026 * Math.sin(v*15-t*2.1) * (1-torsoW)) * pinB * pinEdges + (u - 0.625) * sBreath * 1.75 * torsoW;
        const bv = v - sBreath * (1.28 * pinB);
        return rotPoint(bu, bv, 0.625, 0.545, sHeadRot * 0.22 * collarW);
      }, sCharPlane.offX, sCharPlane.offY, sCharPlane.scale, (high * 0.10 + bass * 0.08 + sb * 0.14) * cfg.glow, 0, 0, 0, t, 0);

      // Shared Head Transform (Arm-Rest Pivoted at 0.625, 0.545)
      const deformSoloShiroHead = (u, v) => {
        let [cu, cv] = rotPoint(u, v, 0.625, 0.545, sHeadRot);
        cu += sHeadShiftX;
        cv += sHeadShiftY;
        const hairSideMask = smoothstep(0.09, 0.17, Math.abs(u - 0.625));
        const hairTipW = smoothstep(0.55, 0.73, v) * Math.max(hairSideMask, smoothstep(0.59, 0.70, v));
        if (hairTipW > 0.01) {
          cu += (roomBreeze.waveAt(u) * 0.0022 + Math.sin(t * 1.75 + v * 12.0 + u * 6.0) * 0.0032) * hairTipW * sHairWave;
        }
        return [cu, cv];
      };

      soloShiroFx.liveEyes = [deformSoloShiroHead(0.585, 0.440), deformSoloShiroHead(0.700, 0.360)];

      // 6. PLANE 3A (INDEPENDENT LOP EARS): Root-pinned Pendulum Physics Behind Head
      updateMesh('solo_shiro_ear_left', (u, v) => {
        const rootPin = smoothstep(0.02, 0.16, Math.hypot((u - 0.485) * ASPECT, v - 0.225));
        const tipW = smoothstep(0.20, 0.48, v);
        const [eu, ev] = rotPoint(u, v, 0.485, 0.225, soloShiroFx.earLAngle * rootPin * (0.30 + 0.70 * tipW));
        return deformSoloShiroHead(eu, ev);
      }, sCharPlane.offX, sCharPlane.offY, sCharPlane.scale, (high * 0.14 + vocal * 0.12 + holdPet * 0.18 + sb * 0.16) * cfg.glow, 0, 0, 0, t, 0);

      updateMesh('solo_shiro_ear_right', (u, v) => {
        const rootPin = smoothstep(0.02, 0.16, Math.hypot((u - 0.768) * ASPECT, v - 0.120));
        const tipW = smoothstep(0.10, 0.36, v);
        const [eu, ev] = rotPoint(u, v, 0.768, 0.120, soloShiroFx.earRAngle * rootPin * (0.30 + 0.70 * tipW));
        return deformSoloShiroHead(eu, ev);
      }, sCharPlane.offX, sCharPlane.offY, sCharPlane.scale, (high * 0.14 + vocal * 0.12 + holdPet * 0.18 + sb * 0.16) * cfg.glow, 0, 0, 0, t, 0);

      // 7. PLANE 3B (HERO HEAD): Clean Head + Live2D Eye-Socket Narrowing + Head Bandage
      soloShiroFx.liveEyes = [deformSoloShiroHead(0.585, 0.440), deformSoloShiroHead(0.700, 0.360)];
      updateMesh('solo_shiro_head', (u, v) => {
        const [eu, ev] = deformEyeSocketNarrowing(u, v, SOLO_EYE_RIG.left, Math.min(1.0, sBlink.headNarrow * 0.72 + lastSoloMicroLife.eyeWarmth));
        return deformSoloShiroHead(eu, ev);
      }, sCharPlane.offX, sCharPlane.offY, sCharPlane.scale, (high * 0.14 + vocal * 0.14 + holdPet * 0.20 + sb * 0.18) * cfg.glow, 0, 0, 0, t, 0);

      // 8. Peeled Closed Eyelids (100% pixel-locked & tone-matched to Head, UNDER Front Bangs!)
      updateMesh('solo_shiro_blink', deformSoloShiroHead, sCharPlane.offX, sCharPlane.offY, sCharPlane.scale, (high * 0.14 + vocal * 0.14 + holdPet * 0.20 + sb * 0.18) * cfg.glow, 0, 0, 0, t, 0, sBlink.blinkAlpha);

      // 9. PLANE 3C (FRONT BANGS & PINK CLIPS): 2nd-Order Spring Physics IN FRONT OF Eyes & Blink!
      updateMesh('solo_shiro_bangs', (u, v) => {
        const tipW = smoothstep(0.24, 0.50, v) * sBlink.bangsHold;
        const ripple = (Math.sin(t * 2.0 + u * 18.0) * 0.0022 + Math.cos(t * 3.1 - u * 26.0) * 0.0008 + soloShiroFx.clipPulse * Math.sin(t * 14.0) * 0.003) * sHairWave;
        const sway = (lBangsSp * 1.5 + ripple) * tipW;
        return deformSoloShiroHead(u + sway, v + Math.abs(sway) * 0.18);
      }, sCharPlane.offX, sCharPlane.offY, sCharPlane.scale, (high * 0.16 + vocal * 0.12 + soloShiroFx.clipPulse * 0.55 + holdPet * 0.18 + sb * 0.16) * cfg.glow, 0, 0, 0, t, 0);

      // Depth-Interleaved Atmosphere Tier 1 (MID: Cozy Floating Motes between Shiro & Bunny Plushie)
      drawDepthAtmosPlane(1, zOffX(0.84), zOffY(0.84), zScale(0.84), t);

      // 10. PLANE 4 (CLOSEST FOREGROUND): Lop-Eared Bunny Plushie & Bandaged Hugging Arms (BPM + Marshmallow Squish!)
      updateMesh('solo_shiro_plush', (u, v) => {
        const pinB = 1.0 - smoothstep(0.95, 1.0, v);
        const du = u - 0.595;
        const dv = v - 0.955;
        const sx = 1.0 + sqWave * 0.052;
        const sy = 1.0 - sqWave * 0.056;
        return [0.595 + du * sx, 0.955 + dv * sy - sBreath * (1.30 * pinB)];
      }, sCharPlane.offX, sCharPlane.offY, sCharPlane.scale, (high * 0.12 + bass * 0.10 + Math.abs(sqWave) * 0.30 + sb * 0.15) * cfg.glow, 0, 0, 0, t, 0);

      // Occluded Slot 0 Neon Rim + Slot 3 Front Lyrics & Foreground Cozy Motes
      soloFinishLyrics(sBgSafe, sCharPlane, shiroBgNeon, bgGlitchAmt, t);
      drawDepthAtmosPlane(2, zOffX(1.12), zOffY(1.12), zScale(1.12), t);
    } else if (loadedCount > 0) {
      const RC = rig.center, RL = rig.left, RR = rig.right;

      // Audio-reactive springs for Background & Foreground (5-band adaptive + stereo)
      const BF = cfg.bgFg;
      if (audioState.kickHit > 0.01 && BF > 0.01) {
        const k = audioState.kickHit * A * BF * P_M;
        springs.bgPulse.impulse(0.48 * k);
        springs.fgPhone.impulse(0.64 * k);
        springs.fgDuvet.impulse(0.32 * k);
        if (phoneRipples.length < 6) {
          phoneRipples.push({ r: 0.018, alpha: Math.min(0.86, 0.36 + k * 0.46), speed: 0.155, fade: 1.40, col: '216, 180, 254', width: 0.0020 });
          if (audioState.kickHit > 0.45 && phoneRipples.length < 6) {
            phoneRipples.push({ r: 0.010, alpha: Math.min(0.70, 0.28 + k * 0.38), speed: 0.215, fade: 1.75, col: '186, 230, 253', width: 0.0014 });
          }
        }
      }
      if (audioState.snareHit > 0.01 && BF > 0.01) {
        springs.fgLaptop.impulse(0.56 * audioState.snareHit * A * BF);
      }

      const bgPulse  = springs.bgPulse.step((audioState.energy * 0.34 + drop * 0.24) * BF, dt);
      const fgPhone  = springs.fgPhone.step((sub * 0.032 + bass * 0.024) * BF, dt);
      const fgLaptop = springs.fgLaptop.step((mid * 0.022 + vocal * 0.020) * BF, dt);
      const fgDuvet  = springs.fgDuvet.step((sub * 0.022 + bass * 0.018) * BF, dt);
      const bgGlitchAmt = audioState.bgGlitch * Math.min(1.6, BF) * (1 - aurora.mix);

      // 01. Background Room (far cinematic depth plane 0.12)
      const bgScaleRaw = zScale(0.12) + Math.max(0, bgPulse * 0.024);
      const bgSafe = clampLayerTransformForEdges(LAYER_DEFS[0].box, zOffX(0.12), zOffY(0.12), bgScaleRaw, camRoll);
      const bgScale = bgSafe.scale;
      const bgOffX = bgSafe.offX;
      const bgOffY = bgSafe.offY;

      // Prepare kinetic lyric texture + independent secondary ad-lib/sub-line texture for this frame
      renderLyricTextureCanvas(effAudioTime, t, bgScale, lyricFrame);
      renderSubLyricTextureCanvas(lyricFrame, t, audioState.stereoPan);
      const canMaskOccludedLyric = (activeLyricDepthSlot === 0 && lyricHasContent && bgLyricDim > 0.01 && useFbo && fboHasStencil);
      if (canMaskOccludedLyric) {
        stencilPassActive = true;
        gl.enable(gl.STENCIL_TEST);
        gl.stencilMask(0x00);
        gl.stencilFunc(gl.ALWAYS, 0, 0xFF);
      }

      const bgNeonPulse = Math.min(1.5, audioState.kickHit * 0.55 + bass * 0.35 + vocal * 0.25);
      const bgNeon = computeBgLyricNeonGlow(
        (activeLyricDepthSlot === 0 && lyricHasContent) ? bgLyricDim : 0,
        bgNeonPulse, drop, cfg.glow, cfg.nightTheme, activeBgLyricFx
      );
      const winSkyAmt = computeWindowLightIntensity(t, smoothAtmos.nightFactor, high) * Math.min(1.3, cfg.glow);
      updateMesh('bg_room', (u, v) => {
        if (bgGlitchAmt > 0.08) {
          u += Math.sin(v * 26.0 + Math.floor(t * 18.0)) * 0.0032 * bgGlitchAmt;
        }
        return [u, v];
      }, bgOffX, bgOffY, bgScale, (high * 0.28 + bass * 0.16) * cfg.glow * BF, 0, 0, bgGlitchAmt, t, Math.max(0, bgPulse) + bgNeon.roomBacklight + dropFx.roomBacklightBoost, 1.0, 0.0, winSkyAmt);

      // Depth-ordered Parallax-Locked Window Weather (rendered strictly behind bg_vines & all 3 characters!)
      if (layerVisible.bg_room) {
        renderWindowWeatherTexture(windowWeatherState, effectiveAtmosTarget, t, effectiveWeatherMode, effectiveWeatherIntensity, prefersReducedMotion);
        drawWindowWeatherLayer(bgOffX, bgOffY, bgScale, t);
      }

      // Depth Slot 0: 100% ON THE BACKGROUND (short chunks forcibly stretched to max frame height with additive neon glow!)
      if (activeLyricDepthSlot === 0) {
        if (stencilPassActive) {
          gl.stencilMask(0x00);
          gl.stencilFunc(gl.ALWAYS, 0, 0xFF);
        }
        drawLyricDepthLayer(bgOffX, bgOffY, bgScale, bgGlitchAmt * 0.35, t, 0.0, bgNeon.tint, false, bgNeon.bloomIntensity, bgNeon.coreBoost);
      }

      // 02. Hanging Ivy Vines & Neon Crosses (depth plane 0.34, driven by unified room breeze + leaf flutter)
      updateMesh('bg_vines', (u, v) => {
        const hang = smoothstep(0.0, 0.50, v);
        const breezeWave = roomBreeze.waveAt(u) * 0.0052 * (0.7 + 0.55 * BF);
        const leafFlutter = Math.sin(t * 2.85 + u * 24.0 + v * 9.0) * 0.0014 * hang * BF;
        const gJitter = bgGlitchAmt > 0.08 ? Math.sin(v * 34.0 + Math.floor(t * 18.0)) * 0.004 * bgGlitchAmt : 0;
        const du = (breezeWave + leafFlutter) * hang + gJitter;
        return [u + du, v + Math.cos(t * 1.05 + u * 6.0) * 0.0022 * hang + Math.abs(du) * 0.18];
      }, zOffX(0.34), zOffY(0.34), zScale(0.34) + Math.max(0, bgPulse * 0.018), (0.18 + high * 0.55 + bass * 0.22 + dropFx.roomBacklightBoost * 0.35) * cfg.glow * BF, 0, 0, bgGlitchAmt * 0.85, t, Math.max(0, bgPulse * 0.6));

      // Depth-Interleaved Atmosphere Tier 0 (BACK: Volumetric Window God-Rays & Far Motes strictly BEHIND all 3 characters!)
      drawDepthAtmosPlane(0, zOffX(0.48), zOffY(0.48), zScale(0.48), t);

      // Trigger sympathetic companion ear perks from shared 3-character social chemistry
      if (socialRes.sympatheticEar === 'center') {
        springs.cEarL.impulse(0.11 * S);
        springs.cEarR.impulse(-0.11 * S);
      } else if (socialRes.sympatheticEar === 'both') {
        springs.lEarR.impulse(-0.12 * S);
        springs.rEarL.impulse(0.12 * S);
      }

      // Step per-character Live2D saccadic spring gaze, petting eye expression, 2nd-order bangs physics & blink curves
      const lEye = stepEyeLife('left',   dt, mouse.x, mouse.y, hL, holdState.petDx, cfg.eyeLife, socialRes.glanceX.left);
      const rEye = stepEyeLife('right',  dt, mouse.x, mouse.y, hR, holdState.petDx, cfg.eyeLife, socialRes.glanceX.right);
      const cEye = stepEyeLife('center', dt, mouse.x, mouse.y, hC, holdState.petDx, cfg.eyeLife, socialRes.glanceX.center);

      const lBlink = combineBlinkAndExpression(stepBlinkCharacter('left',   dt), Math.max(lEye.petClose, lifeRes.sleepyLid), lEye.lidFollow);
      const rBlink = combineBlinkAndExpression(stepBlinkCharacter('right',  dt), Math.max(rEye.petClose, lifeRes.sleepyLid * 0.92), rEye.lidFollow);
      const cBlink = combineBlinkAndExpression(stepBlinkCharacter('center', dt), Math.max(cEye.petClose, lifeRes.sleepyLid * 0.96), cEye.lidFollow);

      const lBangsSp = springs.lBangs.step((roomBreeze.waveAt(0.24) * 0.0011 - lHeadRot * 0.035 + hL * holdState.petDx * 0.0038 - mouse.x * 0.0007) * Hflow, dt);
      const rBangsSp = springs.rBangs.step((roomBreeze.waveAt(0.73) * 0.0012 - rHeadRot * 0.035 + hR * holdState.petDx * 0.0038 - mouse.x * 0.0007) * Hflow, dt);
      const cBangsSp = springs.cBangs.step((roomBreeze.waveAt(0.50) * 0.0012 - cHeadRot * 0.038 + hC * holdState.petDx * 0.0038 - mouse.x * 0.0008) * Hflow, dt);

      const eyeShimmerBase = cfg.eyeLife ? (0.55 + (high * 0.38 + vocal * 0.22 + drop * 0.24) * cfg.glow) : 0.0;
      const lEyeGlow = computeBgLyricEyeGlow(Math.max(bgLyricDim, dropEyeDriveShared) * (1.0 - hL * 0.5), lBlink.blinkAlpha, eyeAudioPulseShared, cfg.glow);
      const rEyeGlow = computeBgLyricEyeGlow(Math.max(bgLyricDim, dropEyeDriveShared) * (1.0 - hR * 0.5), rBlink.blinkAlpha, eyeAudioPulseShared, cfg.glow);
      const cEyeGlow = computeBgLyricEyeGlow(Math.max(bgLyricDim, dropEyeDriveShared) * (1.0 - hC * 0.5), cBlink.blinkAlpha, eyeAudioPulseShared, cfg.glow);
      lastVisualCraft.blink.left = lBlink.b;
      lastVisualCraft.blink.center = cBlink.b;
      lastVisualCraft.blink.right = rBlink.b;
      if (vpNode) {
        vpNode.dataset.blinkLeft     = lBlink.b.toFixed(3);
        vpNode.dataset.blinkCenter   = cBlink.b.toFixed(3);
        vpNode.dataset.blinkRight    = rBlink.b.toFixed(3);
        vpNode.dataset.eyeGlow       = Math.max(lEyeGlow.shaderGlow, cEyeGlow.shaderGlow, rEyeGlow.shaderGlow).toFixed(3);
      }

      // ---- LEFT BUNNY (9 SEPARATED LAYERS locked to unified plane 0.72 so head never detaches on mouse parallax) ----
      const lBodyRise = -lBreath * 0.0085 - hL * 0.005;
      const zL = 0.72;

      // 03. Left Fluffy Tail (with elastic tip whip-lag)
      const lTailLag = Math.max(-0.12, Math.min(0.12, -springs.lTail.v * 0.036));
      updateMesh('left_tail', (u, v) => {
        const [bu, bv] = bendAlongBone(u, v, RL.tail.x, RL.tail.y, RL.tail.tx, RL.tail.ty, lTail * 0.72, lTail * 1.05 + lTailLag);
        return [bu, bv + lBodyRise * 0.5];
      }, zOffX(zL), zOffY(zL), zScale(zL), bass * 0.14 * cfg.glow);

      // 04. Left Pink Hoodie ONLY (ribcage expansion + soft neck-collar follow)
      updateMesh('left_hoodie', (u, v) => {
        const w = smoothstep(0.95, 0.52, v);
        const collarW = smoothstep(0.68, 0.50, v);
        const [cu, cv] = rotPoint(u + (u - RL.torso.x) * lBreath * 0.020 * w, v + lBodyRise * w, RL.neck.x, RL.neck.y, lHeadRot * 0.28 * collarW);
        return [cu, cv];
      }, zOffX(zL), zOffY(zL), zScale(zL), bass * 0.14 * cfg.glow);

      // 05. Cinnamoroll Plush (volume-preserving marshmallow squish + sub-bass bounce + floppy plush ear wiggle!)
      const plushPose = computePlushSquish(lBreath, sub * 0.55 + bass * 0.45, hL, plushSqV, t);
      updateMesh('left_plush', (u, v) => {
        const cx = 0.255, cy = 0.695;
        const pu = cx + (u - cx) * plushPose.sx;
        const pv = cy + (v - cy) * plushPose.sy + lBodyRise * 1.15;
        const earW = smoothstep(0.68, 0.58, v) * smoothstep(0.03, 0.08, Math.abs(u - cx));
        const earFlop = Math.sin(t * 2.4 + (u < cx ? 0 : 1.3)) * 0.0022 * (0.5 + hL + Math.abs(plushSqV) * 3.0) * earW;
        return rotPoint(pu, pv + earFlop, cx, cy, plushPose.rot + lHeadRot * 0.30 + plushTlt * 0.28);
      }, zOffX(zL), zOffY(zL), zScale(zL), (bass * 0.16 + hL * 0.20 + propFx.plushPop * 0.35) * cfg.glow);

      const applyLeftHeadParent = (u, v) => {
        const [ru, rv] = rotPoint(u, v, RL.neck.x, RL.neck.y, lHeadRot);
        return [ru, rv + lBodyRise * 0.88];
      };
      liveEyeGlowState.left.auraAlpha = lEyeGlow.auraAlpha;
      liveEyeGlowState.left.auraScale = lEyeGlow.auraScale;
      liveEyeGlowState.left.eyes = EYE_RIG.left.eyes.map(e => {
        const [du, dv] = deformIrisBlinkAndGaze(e.cx, e.cy, EYE_RIG.left, lBlink, lEye.gx, lEye.gy);
        const [eu, ev] = applyLeftHeadParent(du, dv);
        return { u: eu, v: ev, r: e.rx };
      });

      // 06. Left Head (with local eye-socket vertical narrowing & anatomical upper-lid follow)
      updateMesh('left_head', (u, v) => {
        const [eu, ev] = deformEyeSocketNarrowing(u, v, EYE_RIG.left, lBlink.headNarrow);
        return applyLeftHeadParent(eu, ev);
      }, zOffX(zL), zOffY(zL), zScale(zL), bass * 0.15 * cfg.glow);

      // 07. Left Iris (narrows vertically along tilted eye axis + independent saccadic gaze + BG-lyric glowing eyes!)
      updateMesh('left_iris', (u, v) => {
        const [eu, ev] = deformIrisBlinkAndGaze(u, v, EYE_RIG.left, lBlink, lEye.gx, lEye.gy);
        return applyLeftHeadParent(eu, ev);
      }, zOffX(zL), zOffY(zL), zScale(zL), (bass * 0.18 + hL * 0.16 + lEyeGlow.shaderGlow * 0.28) * cfg.glow, 0, 0, 0, t, 0, lBlink.irisAlpha, eyeShimmerBase + hL * 0.45 + socialBond.affection.left * 0.26, 0.0, lEyeGlow.shaderGlow);

      // 08. Left Blink Eyelid (drawn strictly UNDER Front Bangs & tone-matched to Left Head!)
      updateMesh('left_blink', (u, v) => {
        const [eu, ev] = deformBlinkLidSettle(u, v, EYE_RIG.left, lBlink);
        return applyLeftHeadParent(eu, ev);
      }, zOffX(zL), zOffY(zL), zScale(zL), bass * 0.15 * cfg.glow, 0, 0, 0, t, 0, lBlink.blinkAlpha);

      // 09. Left Front Bangs (2nd-order spring physics + multi-strand ripple, sits cleanly OVER eyes & blink)
      updateMesh('left_bangs', (u, v) => {
        const tipW = smoothstep(0.36, 0.54, v) * lBlink.bangsHold;
        const ripple = (Math.sin(t * 2.1 + u * 22.0 + 0.7) * 0.0010 + Math.cos(t * 3.4 - u * 31.0) * 0.0004) * Hflow;
        const sway = (lBangsSp + ripple) * tipW;
        return applyLeftHeadParent(u + sway, v + Math.abs(sway) * 0.25);
      }, zOffX(zL), zOffY(zL), zScale(zL), bass * 0.15 * cfg.glow);

      // 10. Left Floppy Bunny Ear L (OWN independent layer! Heavy pendulum quadratic bend!)
      updateMesh('left_ear_L', (u, v) => {
        const [bu, bv] = bendAlongBone(u, v, RL.earL.x, RL.earL.y, RL.earL.tx, RL.earL.ty, lEarL * 0.7, lEarL * 1.35);
        return applyLeftHeadParent(bu, bv);
      }, zOffX(zL), zOffY(zL), zScale(zL), bass * 0.16 * cfg.glow);

      // 11. Left Floppy Bunny Ear R (OWN independent layer! Heavy pendulum quadratic bend!)
      updateMesh('left_ear_R', (u, v) => {
        const [bu, bv] = bendAlongBone(u, v, RL.earR.x, RL.earR.y, RL.earR.tx, RL.earR.ty, lEarR * 0.7, lEarR * 1.35);
        return applyLeftHeadParent(bu, bv);
      }, zOffX(zL), zOffY(zL), zScale(zL), bass * 0.16 * cfg.glow);

      // Depth Slot 1: Between Shiro and Rei/Cin (Rei + Cin overlap text; Shiro behind)
      if (activeLyricDepthSlot === 1) {
        drawLyricDepthLayer(zOffX(0.74), zOffY(0.74), zScale(0.74), bgGlitchAmt * 0.25, t);
      }
      if (subLyricDepthSlot === 1 && subLyricHasContent) {
        drawSubLyricDepthLayer(zOffX(0.74), zOffY(0.74), zScale(0.74), bgGlitchAmt * 0.18, t);
      }

      // ---- RIGHT FOX (9 SEPARATED LAYERS locked to unified plane 0.78 so head never detaches on mouse parallax) ----
      const rBodyRise = -rBreath * 0.0085 - hR * 0.005;
      const zR = 0.78;

      // 12. Right Big Fluffy Fox Tail (with elastic tip whip-lag)
      const rTailLag = Math.max(-0.13, Math.min(0.13, -springs.rTail.v * 0.038));
      updateMesh('right_tail', (u, v) => {
        const [bu, bv] = bendAlongBone(u, v, RR.tail.x, RR.tail.y, RR.tail.tx, RR.tail.ty, rTail * 0.70, rTail * 1.12 + rTailLag);
        return [bu, bv + rBodyRise * 0.5];
      }, zOffX(zR), zOffY(zR), zScale(zR), mid * 0.15 * cfg.glow);

      // 13. Right Long Flowing Purple Back Hair (unified window breeze + multi-strand silk wave + elastic whip-lag)
      const rHairLag = Math.max(-0.020, Math.min(0.020, -springs.rHairR.v * 0.016));
      updateMesh('right_backhair', (u, v) => {
        const drop = smoothstep(0.32, 0.92, v);
        const strandPhase = u * 16.0;
        const wave1 = Math.sin(t * 1.95 - drop * 3.8 + strandPhase * 0.22 + 1.8) * 0.0088 * Hflow;
        const wave2 = Math.cos(t * 3.2 - drop * 6.2 - strandPhase * 0.35) * 0.0032 * Hflow * (0.45 + mid);
        const du = (rHairR * drop * 1.18 + (rHairLag + wave1 + wave2) * drop * drop);
        const dv = Math.abs(du) * 0.22 + rBodyRise * 0.72;
        return [u + du, v + dv];
      }, zOffX(zR), zOffY(zR), zScale(zR), mid * 0.18 * cfg.glow);

      // 14. Right Dark Strapped Jacket ONLY (ribcage expansion + soft neck-collar follow)
      updateMesh('right_body', (u, v) => {
        const w = smoothstep(0.95, 0.54, v);
        const collarW = smoothstep(0.70, 0.54, v);
        const [cu, cv] = rotPoint(u + (u - RR.torso.x) * rBreath * 0.020 * w, v + rBodyRise * w, RR.neck.x, RR.neck.y, rHeadRot * 0.28 * collarW);
        return [cu, cv];
      }, zOffX(zR), zOffY(zR), zScale(zR), mid * 0.15 * cfg.glow);

      const applyRightHeadParent = (u, v) => {
        const [ru, rv] = rotPoint(u, v, RR.neck.x, RR.neck.y, rHeadRot);
        return [ru, rv + rBodyRise * 0.88];
      };
      liveEyeGlowState.right.auraAlpha = rEyeGlow.auraAlpha;
      liveEyeGlowState.right.auraScale = rEyeGlow.auraScale;
      liveEyeGlowState.right.eyes = EYE_RIG.right.eyes.map(e => {
        const [du, dv] = deformIrisBlinkAndGaze(e.cx, e.cy, EYE_RIG.right, rBlink, rEye.gx, rEye.gy);
        const [eu, ev] = applyRightHeadParent(du, dv);
        return { u: eu, v: ev, r: e.rx };
      });

      // 15. Right Fox Ear L
      updateMesh('right_ear_L', (u, v) => {
        const [bu, bv] = bendAlongBone(u, v, RR.earL.x, RR.earL.y, RR.earL.tx, RR.earL.ty, rEarL * 0.65, rEarL * 1.2);
        return applyRightHeadParent(bu, bv);
      }, zOffX(zR), zOffY(zR), zScale(zR), mid * 0.18 * cfg.glow);

      // 16. Right Tall Fox Ear R
      updateMesh('right_ear_R', (u, v) => {
        const [bu, bv] = bendAlongBone(u, v, RR.earR.x, RR.earR.y, RR.earR.tx, RR.earR.ty, rEarR * 0.65, rEarR * 1.25);
        return applyRightHeadParent(bu, bv);
      }, zOffX(zR), zOffY(zR), zScale(zR), mid * 0.18 * cfg.glow);

      // 17. Right Head (with local eye-socket vertical narrowing & anatomical upper-lid follow)
      updateMesh('right_head', (u, v) => {
        const [eu, ev] = deformEyeSocketNarrowing(u, v, EYE_RIG.right, rBlink.headNarrow);
        return applyRightHeadParent(eu, ev);
      }, zOffX(zR), zOffY(zR), zScale(zR), mid * 0.18 * cfg.glow);

      // 18. Right Iris (narrows vertically along tilted eye axis + independent saccadic gaze + BG-lyric glowing eyes!)
      updateMesh('right_iris', (u, v) => {
        const [eu, ev] = deformIrisBlinkAndGaze(u, v, EYE_RIG.right, rBlink, rEye.gx, rEye.gy);
        return applyRightHeadParent(eu, ev);
      }, zOffX(zR), zOffY(zR), zScale(zR), (mid * 0.20 + hR * 0.16 + rEyeGlow.shaderGlow * 0.28) * cfg.glow, 0, 0, 0, t, 0, rBlink.irisAlpha, eyeShimmerBase + hR * 0.45 + socialBond.affection.right * 0.26, 0.0, rEyeGlow.shaderGlow);

      // 19. Right Blink Eyelid (drawn strictly UNDER Front Bangs & tone-matched to Right Head!)
      updateMesh('right_blink', (u, v) => {
        const [eu, ev] = deformBlinkLidSettle(u, v, EYE_RIG.right, rBlink);
        return applyRightHeadParent(eu, ev);
      }, zOffX(zR), zOffY(zR), zScale(zR), mid * 0.18 * cfg.glow, 0, 0, 0, t, 0, rBlink.blinkAlpha);

      // 20. Right Front Bangs & Diamond Clip (2nd-order spring physics + multi-strand ripple, sits cleanly OVER eyes & blink)
      updateMesh('right_bangs', (u, v) => {
        const tipW = smoothstep(0.42, 0.58, v) * rBlink.bangsHold;
        const ripple = (Math.sin(t * 2.0 + u * 20.0 + 1.9) * 0.0010 + Math.cos(t * 3.2 - u * 29.0) * 0.0004) * Hflow;
        const sway = (rBangsSp + ripple) * tipW;
        return applyRightHeadParent(u + sway, v + Math.abs(sway) * 0.25);
      }, zOffX(zR), zOffY(zR), zScale(zR), mid * 0.18 * cfg.glow);

      // Depth Slot 2: Between Shiro/Rei and Cinnamley (ONLY Cin overlaps text!)
      if (activeLyricDepthSlot === 2) {
        drawLyricDepthLayer(zOffX(0.86), zOffY(0.86), zScale(0.86), bgGlitchAmt * 0.22, t);
      }
      if (subLyricDepthSlot === 2 && subLyricHasContent) {
        drawSubLyricDepthLayer(zOffX(0.86), zOffY(0.86), zScale(0.86), bgGlitchAmt * 0.16, t);
      }

      // Depth-Interleaved Atmosphere Tier 1 (MID: Floating Dust/Fireflies/Petals IN FRONT OF Shiro & Rei, OCCLUDED BEHIND Cinnamley!)
      drawDepthAtmosPlane(1, zOffX(0.85), zOffY(0.85), zScale(0.85), t);

      // ---- CENTER ANGEL (9 SEPARATED LAYERS locked to unified plane 1.00 so head stays tucked in collar) ----
      const cBodyRise = -cBreath * 0.0095 - hC * 0.005;
      const zC = 1.00;

      // 21. Center White Long Back Hair (unified window breeze + multi-strand silk wave + elastic whip-lag)
      const cHairLagL = Math.max(-0.020, Math.min(0.020, -springs.cHairL.v * 0.016));
      const cHairLagR = Math.max(-0.020, Math.min(0.020, -springs.cHairR.v * 0.016));
      updateMesh('center_backhair', (u, v) => {
        const drop = smoothstep(0.24, 0.88, v);
        const sideT = smoothstep(RC.neck.x - 0.06, RC.neck.x + 0.06, u);
        const hairSpring = cHairL + (cHairR - cHairL) * sideT;
        const hairLag = cHairLagL + (cHairLagR - cHairLagL) * sideT;
        const strandPhase = u * 18.0;
        const wave1 = Math.sin(t * 2.15 - drop * 4.2 + sideT * 1.1 + strandPhase * 0.18) * 0.0095 * Hflow;
        const wave2 = Math.sin(t * 3.45 - drop * 6.6 - strandPhase * 0.28) * 0.0032 * Hflow * (0.45 + mid);
        const du = (hairSpring * drop * 1.18 + (hairLag + wave1 + wave2) * drop * drop);
        const dv = Math.abs(du) * 0.22 + cBodyRise * 0.65;
        return [u + du, v + dv];
      }, zOffX(zC), zOffY(zC), zScale(zC), high * 0.18 * cfg.glow);

      // 22. Center White Techwear Jacket ONLY (ribcage expansion + soft neck-collar follow)
      updateMesh('center_body', (u, v) => {
        const w = smoothstep(0.95, 0.42, v);
        const collarW = smoothstep(0.58, 0.40, v);
        const [cu, cv] = rotPoint(u + (u - RC.torso.x) * cBreath * 0.023 * w, v + cBodyRise * w, RC.neck.x, RC.neck.y, cHeadRot * 0.28 * collarW);
        return [cu, cv];
      }, zOffX(zC), zOffY(zC), zScale(zC), bass * 0.14 * cfg.glow);

      const applyCenterHeadParent = (u, v) => {
        const [ru, rv] = rotPoint(u, v, RC.neck.x, RC.neck.y, cHeadRot);
        return [ru, rv + cBodyRise * 0.88 + cHeadNod];
      };
      liveEyeGlowState.center.auraAlpha = cEyeGlow.auraAlpha;
      liveEyeGlowState.center.auraScale = cEyeGlow.auraScale;
      liveEyeGlowState.center.eyes = EYE_RIG.center.eyes.map(e => {
        const [du, dv] = deformIrisBlinkAndGaze(e.cx, e.cy, EYE_RIG.center, cBlink, cEye.gx, cEye.gy);
        const [eu, ev] = applyCenterHeadParent(du, dv);
        return { u: eu, v: ev, r: e.rx };
      });

      // 23. Center Left Fox Ear
      updateMesh('center_ear_L', (u, v) => {
        const [bu, bv] = bendAlongBone(u, v, RC.earL.x, RC.earL.y, RC.earL.tx, RC.earL.ty, cEarL * 0.65, cEarL * 1.25);
        return applyCenterHeadParent(bu, bv);
      }, zOffX(zC), zOffY(zC), zScale(zC), high * 0.20 * cfg.glow);

      // 24. Center Right Tall Fox Ear
      updateMesh('center_ear_R', (u, v) => {
        const [bu, bv] = bendAlongBone(u, v, RC.earR.x, RC.earR.y, RC.earR.tx, RC.earR.ty, cEarR * 0.65, cEarR * 1.25);
        return applyCenterHeadParent(bu, bv);
      }, zOffX(zC), zOffY(zC), zScale(zC), high * 0.20 * cfg.glow);

      // 25. Center Head (with local eye-socket vertical narrowing & anatomical upper-lid follow)
      updateMesh('center_head', (u, v) => {
        const [eu, ev] = deformEyeSocketNarrowing(u, v, EYE_RIG.center, cBlink.headNarrow);
        const cheekHair = smoothstep(0.34, 0.45, ev) * smoothstep(0.055, 0.12, Math.abs(eu - RC.neck.x));
        const hu = eu + (cHairL * 0.24 + Math.sin(t * 2.2 + eu * 18) * 0.0016 * Hflow) * cheekHair;
        return applyCenterHeadParent(hu, ev);
      }, zOffX(zC), zOffY(zC), zScale(zC), (high * 0.18 + bass * 0.10) * cfg.glow);

      // 26. Center Iris (narrows vertically along tilted eye axis + independent saccadic gaze + BG-lyric glowing eyes!)
      updateMesh('center_iris', (u, v) => {
        const [eu, ev] = deformIrisBlinkAndGaze(u, v, EYE_RIG.center, cBlink, cEye.gx, cEye.gy);
        return applyCenterHeadParent(eu, ev);
      }, zOffX(zC), zOffY(zC), zScale(zC), (high * 0.22 + bass * 0.12 + hC * 0.18 + cEyeGlow.shaderGlow * 0.30) * cfg.glow, 0, 0, 0, t, 0, cBlink.irisAlpha, eyeShimmerBase + hC * 0.50 + socialBond.affection.center * 0.28, 0.0, cEyeGlow.shaderGlow);

      // 27. Center Blink Eyelid (drawn strictly UNDER Front Bangs & tone-matched to Center Head!)
      updateMesh('center_blink', (u, v) => {
        const [eu, ev] = deformBlinkLidSettle(u, v, EYE_RIG.center, cBlink);
        return applyCenterHeadParent(eu, ev);
      }, zOffX(zC), zOffY(zC), zScale(zC), (high * 0.18 + bass * 0.10) * cfg.glow, 0, 0, 0, t, 0, cBlink.blinkAlpha);

      // 28. Center Front Bangs (2nd-order spring physics + multi-strand ripple, sits cleanly OVER eyes & blink)
      updateMesh('center_bangs', (u, v) => {
        const tipW = smoothstep(0.26, 0.40, v) * cBlink.bangsHold;
        const ripple = (Math.sin(t * 2.2 + u * 24.0) * 0.0010 + Math.cos(t * 3.5 - u * 32.0) * 0.0004) * Hflow;
        const sway = (cBangsSp + ripple) * tipW;
        return applyCenterHeadParent(u + sway, v + Math.abs(sway) * 0.25);
      }, zOffX(zC), zOffY(zC), zScale(zC), (high * 0.18 + bass * 0.10) * cfg.glow);

      // 29. Center Glowing Double Neon Halo (2.5D perspective tilt + levitation + vocal/drop glow & interactive chime)
      updateMesh('center_halo', (u, v) => {
        const tiltScaleY = 1.0 + Math.sin(t * 1.45) * 0.065 + Math.cos(t * 0.72) * 0.03 + hC * 0.08 + haloRip * 0.05;
        const dy = (v - RC.halo.y) * tiltScaleY;
        const [ru, rv] = rotPoint(u, RC.halo.y + dy, RC.halo.x, RC.halo.y, cHaloR + cHeadRot * 0.45);
        return [ru + cHeadRot * 0.16, rv + cHaloY - Math.max(0, haloRip) * 0.012 - drop * 0.006 + cBodyRise * 0.5];
      }, zOffX(zC), zOffY(zC), zScale(zC), (0.25 + high * 0.55 + vocal * 0.45 + drop * 0.42 + hC * 0.72 + Math.max(0, haloRip) * 0.65 + sgC.haloGlow) * cfg.glow);

      // Occluded Background-Lyric Highlight Rim: renders delicate glowing neon glyph outline ONLY where characters cover Slot 0 lyric!
      if (activeLyricDepthSlot === 0 && lyricHasContent && bgLyricDim > 0.01) {
        const introQuiet = 1.0 - Math.min(0.88, (lastTrackIntro ? lastTrackIntro.cardAlpha : 0) * 0.92);
        const edgeAlpha = bgNeon.rimAlpha * (1.0 - holdState.progress * 0.55) * introQuiet;
        if (stencilPassActive) {
          gl.stencilMask(0x00);
          gl.stencilFunc(gl.EQUAL, 1, 0xFF);
          gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        }
        drawLyricDepthLayer(bgOffX, bgOffY, bgScale, bgGlitchAmt * 0.35, t, edgeAlpha, bgNeon.tint, true);
        if (stencilPassActive) {
          stencilPassActive = false;
          gl.disable(gl.STENCIL_TEST);
        }
      } else if (stencilPassActive) {
        stencilPassActive = false;
        gl.disable(gl.STENCIL_TEST);
      }

      // Depth Slot 3: Clearly IN FRONT of all 3 characters (unoccluded front plane)
      if (activeLyricDepthSlot === 3) {
        drawLyricDepthLayer(px * 0.92 + holdCam.offX * 0.55 + lCamX * 0.55, py * 0.92 + holdCam.offY * 0.55 + lCamY * 0.55, 1.0 + camBreath * 0.30 + holdCam.zoom * 0.35 + lCamZoom * 0.45, bgGlitchAmt * 0.14, t);
      }
      if (subLyricDepthSlot === 3 && subLyricHasContent) {
        drawSubLyricDepthLayer(px * 0.92 + holdCam.offX * 0.55 + lCamX * 0.55, py * 0.92 + holdCam.offY * 0.55 + lCamY * 0.55, 1.0 + camBreath * 0.30 + holdCam.zoom * 0.35 + lCamZoom * 0.45, bgGlitchAmt * 0.10, t);
      }

      // ---- FOREGROUND (3 SEPARATED CINEMATIC DEPTH PLANES: duvet -> headphones -> laptop) ----
      updateMesh('fg_duvet', (u, v) => {
        const w = 1 - smoothstep(0.88, 1.0, v);
        const wave = (fgDuvet * 0.18 + Math.sin(t * 2.2 + u * 8.0) * 0.0018 * BF) * w;
        return [u, v - wave];
      }, zOffX(1.06), zOffY(1.06), zScale(1.06), (bass * 0.18 + high * 0.08) * cfg.glow * BF);

      updateMesh('fg_headphones', (u, v) => {
        const hx = 0.055, hy = 0.875;
        const pinL = smoothstep(0.0, 0.045, u);
        const thump = 1 + (fgPhone * 0.12 + bass * 0.022 * BF + propHpV * 0.14) * pinL;
        const lift = -(Math.abs(fgPhone) * 0.012 + Math.max(0, propHpV) * 0.014) * pinL;
        return [hx + (u - hx) * thump, hy + (v - hy) * thump + lift];
      }, zOffX(1.12), zOffY(1.12), zScale(1.12), (0.16 + bass * 0.58 + propFx.hpBoost * 0.55) * cfg.glow * BF);

      updateMesh('fg_laptop', (u, v) => {
        const pinR = 1 - smoothstep(0.955, 1.0, u);
        const [ru, rv] = rotPoint(u, v, 0.915, 0.965, -(fgLaptop * 0.085 + propLpV * 0.095) * pinR);
        const bounce = -(Math.max(0, fgLaptop) * 0.010 + Math.max(0, propLpV) * 0.012) * pinR;
        return [ru, rv + bounce];
      }, zOffX(1.12), zOffY(1.12), zScale(1.12), (0.14 + high * 0.44 + mid * 0.18 + (propFx.laptopSweep >= 0 ? 0.35 : 0)) * cfg.glow * BF);

      // Depth-Interleaved Atmosphere Tier 2 (FRONT: Close-Camera Shallow-DOF Bokeh Motes & Petals in front of Foreground Props)
      drawDepthAtmosPlane(2, zOffX(1.14), zOffY(1.14), zScale(1.14), t);
    }

    // PASS 2: Full-Screen Audio-Reactive GLSL Post-Processing Filters (6 Pro Layers + Drop Show + Focus Vignette)
    const effFishBeat = Math.min(1.85, fisheyeEnv + dropFx.fisheyeBoost);
    lastActiveFishK = (useFbo && cfg.filtersMaster)
      ? (cfg.fxFisheye * (1.0 + effFishBeat * 0.24) * (1.0 - holdState.progress * 0.22)) * 0.55
      : 0;
    if (useFbo) {
      const scatter = aurora.mix * Math.min(1.4,cfg.glow) * (.74+.23*aurora.bass+.18*aurora.air);
      const diffusionTex = scatter > .001 && diffuseRoom ? diffuseRoom() : null;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.disable(gl.BLEND);
      gl.useProgram(postProg);
      if (diffusionTex) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, diffusionTex);
      }
      gl.uniform1i(pLocDiffusion, diffusionTex ? 1 : 0);
      gl.uniform1f(pLocScatter, diffusionTex ? scatter : 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sceneTex);
      gl.uniform1i(pLocScene, 0);
      gl.uniform2f(pLocRes, glCanvas.width, glCanvas.height);
      gl.uniform1f(pLocTime, t);
      gl.uniform1f(pLocBass, sub * 0.50 + bass * 0.50);
      gl.uniform1f(pLocMid, mid);
      gl.uniform1f(pLocHigh, high);
      gl.uniform1f(pLocKick, fxKick);
      gl.uniform1f(pLocSnare, fxSnare);
      gl.uniform1f(pLocVocal, vocal);
      gl.uniform1f(pLocDrop, Math.min(1.25, Math.max(drop, directorState.dropShowMix * 0.85)));
      nightVal += (smoothAtmos.nightFactor - nightVal) * (1 - Math.exp(-dt * 6.5));
      gl.uniform1f(pLocEn, cfg.filtersMaster ? 1.0 : 0.0);
      gl.uniform1f(pLocNight, nightVal);
      gl.uniform3f(pLocRayTint, smoothAtmos.rayTint[0], smoothAtmos.rayTint[1], smoothAtmos.rayTint[2]);
      gl.uniform3f(pLocShadowTint, smoothAtmos.shadowTint[0], smoothAtmos.shadowTint[1], smoothAtmos.shadowTint[2]);
      gl.uniform3f(pLocHiTint, smoothAtmos.hiTint[0], smoothAtmos.hiTint[1], smoothAtmos.hiTint[2]);
      gl.uniform1f(pLocWeatherDim, smoothAtmos.weatherDim);
      gl.uniform1f(pLocLightning, lastWeatherFx.lightningFlash);
      gl.uniform1f(pLocFisheye, cfg.fxFisheye);
      gl.uniform1f(pLocFishBeat, effFishBeat);
      gl.uniform1f(pLocChroma, Math.min(2.2, cfg.fxChroma * dropFx.chromaMult + soloState.transitionFlash * 0.32));
      gl.uniform1f(pLocRays, Math.min(2.2, cfg.fxRays + dropFx.raysBoost*(1-.75*aurora.mix) + (soloState.displayChar === 'right' ? soloReiFx.moonMix * 0.42 : (soloState.displayChar === 'left' ? soloShiroFx.starlightMix * 0.40 : 0))));
      gl.uniform1f(pLocGlitch, Math.max(0, Math.min(2.2, cfg.fxGlitch + dropFx.glitchBoost*(1-aurora.mix) + soloState.transitionFlash * 0.16)));
      const dropPost = Math.min(1.25, Math.max(drop, directorState.dropShowMix * 0.85));
      const bloomRes = computeFilmicBloomParams(cfg.glow, cfg.fxGrade, smoothAtmos.nightFactor, dropPost, holdState.progress);
      gl.uniform1f(pLocDetail, cfg.fxDetail);
      gl.uniform1f(pLocGrade, cfg.fxGrade);
      gl.uniform1f(pLocGrain, cfg.fxGrain);
      gl.uniform1f(pLocBloom, IS_SOFTWARE_GL ? 0.0 : bloomRes.bloomAmt);
      if (vpNode) vpNode.dataset.bloom = bloomRes.bloomAmt.toFixed(3);
      gl.uniform1f(pLocFocus, holdState.progress);
      if (typeof syncAmbientClockVisibility === 'function') syncAmbientClockVisibility();
      const introFlashVal = Math.max(
        holdState.active ? computeHoldIntroPhase(t - holdState.introStart).flareAlpha : 0.0,
        soloState.transitionFlash * 0.14
      );
      gl.uniform1f(pLocIntroFlash, introFlashVal);
      const soloPostFocus = soloState.displayChar === 'left'
        ? { u: 0.635, v: 0.40 }
        : (soloState.displayChar === 'right'
          ? { u: 0.635, v: 0.47 }
          : (soloState.displayChar === 'center' ? { u: 0.695, v: 0.423 } : null));
      const fMetaPt = soloPostFocus || (holdState.lastChar ? CHAR_META[holdState.lastChar].focus : null);
      if (fMetaPt) {
        const [fpx, fpy] = uvToScreen(fMetaPt.u, fMetaPt.v, zOffX(0.85), zOffY(0.85), zScale(0.85), 1.0, 1.0, false);
        gl.uniform2f(pLocFocusPt, fpx, 1.0 - fpy);
      } else {
        gl.uniform2f(pLocFocusPt, 0.5, 0.5);
      }
      gl.uniform1f(pLocCineDof, IS_SOFTWARE_GL ? 0.0 : cineFx.dof);
      const cineFocusU = soloPostFocus ? soloPostFocus.u : cineFx.focusU;
      const cineFocusV = soloPostFocus ? soloPostFocus.v : cineFx.focusV;
      const [cpx, cpy] = uvToScreen(cineFocusU, cineFocusV, zOffX(0.85), zOffY(0.85), zScale(0.85), 1.0, 1.0, false);
      gl.uniform2f(pLocCineFocusPt, Math.max(0.05, Math.min(0.95, cpx)), Math.max(0.05, Math.min(0.95, 1.0 - cpy)));
      gl.uniform1f(pLocCutBreath, IS_SOFTWARE_GL ? 0.0 : cineFx.cutBreath);
      gl.uniform1f(pLocSketch, computeSketchShaderMix(cfg.fxSketch, cfg.filtersMaster, IS_SOFTWARE_GL));
      gl.uniform2f(pLocMotionVel, lastMotionBlur.velX, lastMotionBlur.velY);
      gl.uniform1f(pLocMotionZoom, lastMotionBlur.velZoom);
      gl.uniform1f(pLocMotionRoll, lastMotionBlur.velRoll);
      gl.uniform1f(pLocMotionFocal, lastMotionBlur.focalProtect ?? 0.48);
      gl.uniform1f(pLocMotionChroma, IS_SOFTWARE_GL ? 0.0 : (lastMotionBlur.shutterChroma || 0));
      gl.uniform1f(pLocCineMix, lastCineParams.mix);
      gl.uniform1f(pLocAnamorphic, lastCineParams.anamorphicFlare * (1 - .50*aurora.mix));
      const cp = lastCineParams.profile || getCinemaLookProfile(cfg.cinemaLook);
      gl.uniform3f(pLocCineShadow, cp.shadowTint[0], cp.shadowTint[1], cp.shadowTint[2]);
      gl.uniform3f(pLocCineHi, cp.hiTint[0], cp.hiTint[1], cp.hiTint[2]);
      gl.uniform3f(pLocCineFlare, cp.flareTint[0], cp.flareTint[1], cp.flareTint[2]);
      gl.uniform1f(pLocCineSat, cp.sat);
      const wAmp = lastCineParams.gateWeaveAmp || 0;
      gl.uniform2f(pLocCineWeave, wAmp * Math.sin(t * 1.9 + 0.7), wAmp * Math.cos(t * 2.5 + 1.4));
      gl.uniform1f(pLocCineEdge, lastCineParams.edgeFringe || 0);
      gl.uniform1f(pLocRackFocus, IS_SOFTWARE_GL ? 0.0 : (lastCineParams.rackFocus || 0));
      gl.uniform1f(pLocPerLayerDof, (lastOpticalDof && lastOpticalDof.enabled) ? 1.0 : 0.0);
      const effMist = cfg.filtersMaster
        ? Math.max(0, Math.min(1.65, (Number(cfg.fxMist ?? 0.42) || 0) + (lastCineParams.mistBoost || 0)))
        : 0;
      const effVibrance = cfg.filtersMaster
        ? (lastCineParams.vibrance || ((cp.vibrance ?? 0.10) * Math.min(1.0, cfg.fxGrade)))
        : 0;
      gl.uniform1f(pLocMist, effMist);
      const optical=lyricFrame && !lyricFrame.isWhisper && !lyricFrame.isIdleDemo &&
        cfg.showLyrics && cfg.filtersMaster && !prefersReducedMotion
        ? wordMoment(lyricFrame.chunk.words.find(w=>lyricFrame.adjT>=w.start && lyricFrame.adjT<w.end),
          lyricFrame.adjT,cfg.wordAccent*lyricFrame.chunkAlpha*(1-holdState.progress)) : null;
      if(optical && optical.kind!=='trace'){
        const mode={glass:1,signal:2,volt:2}[optical.kind]||3;
        gl.uniform4f(pLocWordOptics,optical.strength*(optical.kind==='mist' ? .38:1),optical.p,mode,optical.seed);
      }else gl.uniform4f(pLocWordOptics,0,0,0,0);
      if(vpNode)vpNode.dataset.wordFx=optical?.kind||'none';
      gl.uniform1f(pLocVibrance, effVibrance);
      const crtU = lastVisualCraft.crt || { enabled: false, mix: 0, scanline: 0, edgeChroma: 0 };
      gl.uniform4f(pLocDropCrt, crtU.enabled ? crtU.mix : 0.0, crtU.scanline, crtU.edgeChroma, t);
      if (vpNode) vpNode.dataset.mist = effMist.toFixed(2);
      if (locUv >= 0 && locUv !== pLocQuad) gl.disableVertexAttribArray(locUv);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(pLocQuad);
      gl.vertexAttribPointer(pLocQuad, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    renderOverlayFX(t, dt, lyricFrame, zOffX(1.12), zOffY(1.12), zScale(1.12), zOffX(0.12), zOffY(0.12), zScale(0.12));

    if (++meterFrame % 3 === 0) updateMetersUI();

  }

