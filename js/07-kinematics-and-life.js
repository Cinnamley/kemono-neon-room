'use strict';
// Hierarchical kinematics, eye/blink rig, settings, circadian & BPM

  // =========================================================================
  // 6. HIERARCHICAL GEOMETRIC BENDING & KINEMATICS
  // =========================================================================
  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  function rotPoint(u, v, px, py, angle) {
    if (Math.abs(angle) < 1e-6) return [u, v];
    const c = Math.cos(angle), s = Math.sin(angle);
    const dx = (u - px) * ASPECT, dy = v - py;
    return [(dx * c - dy * s) / ASPECT + px, (dx * s + dy * c) + py];
  }

  function bendAlongBone(u, v, ax, ay, bx, by, baseAngle, curlAngle) {
    const ux = (bx - ax) * ASPECT, uy = by - ay;
    const len = Math.hypot(ux, uy) + 1e-6;
    const dx = (u - ax) * ASPECT, dy = v - ay;
    const s = Math.max(0, Math.min(1.25, (dx * ux + dy * uy) / (len * len)));
    const localAngle = baseAngle * s + curlAngle * s * s;
    return rotPoint(u, v, ax, ay, localAngle);
  }

  function segProj(u, v, ax, ay, bx, by) {
    const px = (u - ax) * ASPECT, py = v - ay;
    const vx = (bx - ax) * ASPECT, vy = by - ay;
    const l2 = vx * vx + vy * vy + 1e-6;
    const t = Math.max(0, Math.min(1, (px * vx + py * vy) / l2));
    return { dist: Math.hypot(px - t * vx, py - t * vy), t };
  }

  // =========================================================================
  // 6B. LIVE2D EYE-NARROWING BLINK ENGINE (EYE APERTURE NARROWING + FADE IN/OUT)
  // =========================================================================
  const EYE_RIG = {
    left: {
      tilt: 0.357, // Shiro head tilt (+20.45 deg clockwise)
      eyes: [
        { cx: 0.2173, cy: 0.4575, rx: 0.0175, ry: 0.0160, closeBias: 0.14 },
        { cx: 0.2808, cy: 0.4996, rx: 0.0140, ry: 0.0155, closeBias: 0.14 }
      ]
    },
    center: {
      tilt: -0.412, // Cinnamley head tilt (-23.6 deg counter-clockwise)
      eyes: [
        { cx: 0.4837, cy: 0.3654, rx: 0.0150, ry: 0.0165, closeBias: 0.14 },
        { cx: 0.5393, cy: 0.3222, rx: 0.0140, ry: 0.0145, closeBias: 0.14 }
      ]
    },
    right: {
      tilt: -0.649, // Rei head tilt (-37.2 deg counter-clockwise)
      eyes: [
        { cx: 0.7009, cy: 0.5362, rx: 0.0135, ry: 0.0155, closeBias: 0.14 },
        { cx: 0.7522, cy: 0.4670, rx: 0.0165, ry: 0.0185, closeBias: 0.14 }
      ]
    }
  };

  // Portrait-calibrated Live2D eye-socket narrowing rigs for dedicated Solo Character scenes
  const SOLO_EYE_RIG = {
    left: {
      tilt: -0.372, // Shiro close-up portrait eye line
      eyes: [
        { cx: 0.585, cy: 0.440, rx: 0.036, ry: 0.040, closeBias: 0.14 },
        { cx: 0.700, cy: 0.360, rx: 0.034, ry: 0.038, closeBias: 0.14 }
      ]
    },
    center: {
      tilt: -0.246, // Cin close-up portrait eye line
      eyes: [
        { cx: 0.633, cy: 0.440, rx: 0.034, ry: 0.038, closeBias: 0.14 },
        { cx: 0.752, cy: 0.386, rx: 0.034, ry: 0.038, closeBias: 0.14 }
      ]
    },
    right: {
      tilt: -0.412, // Rei close-up portrait eye line
      eyes: [
        { cx: 0.592, cy: 0.505, rx: 0.030, ry: 0.034, closeBias: 0.14 },
        { cx: 0.682, cy: 0.435, rx: 0.030, ry: 0.034, closeBias: 0.14 }
      ]
    }
  };

  function blinkSmoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  // Surgical twin-ellipse alpha mask & purple-fringe stripper for *_blink textures:
  // Keeps 100% opaque coverage over both closed eyelids & eye sockets while smoothly
  // tapering away oversized forehead/cheek lavender cutout halos and stray corner pixels.
  function computeBlinkMaskFactor(lu, lv, box, eyeRig, origAlpha, isSolo = false) {
    if (!eyeRig || !box || origAlpha <= 0.004) return 0;
    const edgeX = blinkSmoothstep(0.0, 0.045, Math.min(lu, 1.0 - lu));
    const edgeY = blinkSmoothstep(0.0, 0.045, Math.min(lv, 1.0 - lv));
    const edgeMask = edgeX * edgeY;
    if (edgeMask <= 0.001) return 0;

    const u = box[0] + (box[2] - box[0]) * lu;
    const v = box[1] + (box[3] - box[1]) * lv;
    const c = Math.cos(eyeRig.tilt);
    const s = Math.sin(eyeRig.tilt);
    const rxMul = isSolo ? 1.82 : 1.92;
    const ryUpMul = isSolo ? 1.44 : 1.48;
    const ryDownMul = isSolo ? 1.36 : 1.40;

    let eyeMask = 0;
    for (let i = 0; i < eyeRig.eyes.length; i++) {
      const e = eyeRig.eyes[i];
      const cyShift = e.cy + e.ry * 0.10;
      const dx = (u - e.cx) * ASPECT;
      const dy = v - cyShift;
      const lx =  dx * c + dy * s;
      const ly = -dx * s + dy * c;
      const rxIso = e.rx * ASPECT * rxMul;
      const ryIso = e.ry * (ly < 0 ? ryUpMul : ryDownMul);
      const r = Math.hypot(lx / rxIso, ly / ryIso);
      if (r < 1.0) {
        const w = r <= 0.66 ? 1.0 : (1.0 - blinkSmoothstep(0.66, 1.0, r));
        if (w > eyeMask) eyeMask = w;
      }
    }
    if (eyeMask <= 0.001) return 0;
    // Strip wide semi-transparent purple/lavender outer airbrush fringe from original cutout
    const cleanOrig = blinkSmoothstep(0.22, 0.88, origAlpha);
    return cleanOrig * eyeMask * edgeMask;
  }

  function sanitizeBlinkTexture(def, source) {
    if (!def || !def.id || !def.id.endsWith('_blink') || !def.box || typeof document === 'undefined') return source;
    const isSolo = def.id.startsWith('solo_');
    const rigKey = def.id.includes('shiro') || def.id.startsWith('left_') ? 'left'
      : (def.id.includes('rei') || def.id.startsWith('right_') ? 'right' : 'center');
    const eyeRig = isSolo ? SOLO_EYE_RIG[rigKey] : EYE_RIG[rigKey];
    if (!eyeRig) return source;
    const w = source.naturalWidth || source.width || 0;
    const h = source.naturalHeight || source.height || 0;
    if (w <= 0 || h <= 0) return source;
    try {
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const ctx2 = cv.getContext('2d');
      ctx2.drawImage(source, 0, 0, w, h);
      const imgData = ctx2.getImageData(0, 0, w, h);
      const data = imgData.data;
      const invW = 1.0 / Math.max(1, w - 1);
      const invH = 1.0 / Math.max(1, h - 1);
      for (let y = 0; y < h; y++) {
        const lv = y * invH;
        const rowOff = y * w * 4;
        for (let x = 0; x < w; x++) {
          const idx = rowOff + x * 4;
          const a0 = data[idx + 3];
          if (a0 === 0) continue;
          const outA = computeBlinkMaskFactor(x * invW, lv, def.box, eyeRig, a0 / 255.0, isSolo);
          data[idx + 3] = Math.round(Math.max(0, Math.min(1, outA)) * 255);
        }
      }
      ctx2.putImageData(imgData, 0, 0);
      return cv;
    } catch (_) {
      return source;
    }
  }

  // Slow, calm blink envelope in [0, 1]: gentle narrowing close (40%) -> soft closed hold (16%) -> silky ease-in-out open (44%)
  function computeBlinkEnvelope(normT) {
    const p = Math.max(0, Math.min(1, Number(normT) || 0));
    if (p <= 0 || p >= 1) return 0;
    if (p < 0.40) {
      const u = p / 0.40;
      return u * u * (3 - 2 * u);
    }
    if (p <= 0.56) return 1.0;
    const u = (p - 0.56) / 0.44;
    return Math.max(0, 1.0 - u * u * (3 - 2 * u));
  }

  // Narrow-first, zero-white-sclera Live2D crossfade:
  // 1) b = 0.00..0.44: eye socket (head sclera) & iris narrow TOGETHER while iris stays 100% OPAQUE (never exposes bare white sclera!)
  // 2) b = 0.44..0.86: closed eyelid (*_blink) smoothly fades in ON TOP of the narrowed opaque iris
  // 3) b = 0.85..0.95: only AFTER closed eyelid fully covers the eye does irisAlpha fade cleanly to 0
  function computeBlinkBlend(blinkVal) {
    const b = Math.max(0, Math.min(1, Number(blinkVal) || 0));
    const narrow      = blinkSmoothstep(0.0, 0.78, b);
    const irisScaleY  = 1.0 - narrow * 0.84;                  // Narrows cleanly alongside eyelids (never faster than sclera collapse!)
    const blinkAlpha  = blinkSmoothstep(0.44, 0.86, b);       // Closed eyelid fades smoothly over narrowed slit
    const irisAlpha   = 1.0 - blinkSmoothstep(0.85, 0.95, b); // Stays 100% opaque until *_blink covers eye -> ZERO white sclera flash!
    const bangsHold   = 1.0 - blinkSmoothstep(0.05, 0.40, b); // Settles bangs sway completely before blink fades in
    const blinkScaleY = 1.0;                                  // Exact 1:1 pixel alignment prevents feathered-edge ghosting
    const blinkLift   = 0.0;
    const headNarrow  = narrow;                               // Keep eye socket tightly collapsed throughout closed crossfade
    return { b, narrow, irisScaleY, irisAlpha, blinkAlpha, bangsHold, blinkScaleY, blinkLift, headNarrow };
  }

  // Narrows the open eye sockets on *_head along each eye's exact tilted vertical axis with a flat-topped sclera plateau
  // so the ENTIRE white sclera collapses completely shut behind the iris (zero white band leaking above/below!)
  function deformEyeSocketNarrowing(u, v, eyeRig, narrowAmt) {
    if (!eyeRig || narrowAmt <= 0.001) return [u, v];
    const c = Math.cos(eyeRig.tilt);
    const s = Math.sin(eyeRig.tilt);
    let nu = u, nv = v;
    for (let i = 0; i < eyeRig.eyes.length; i++) {
      const e = eyeRig.eyes[i];
      const dx = (nu - e.cx) * ASPECT;
      const dy = nv - e.cy;
      const lx =  dx * c + dy * s;
      const ly = -dx * s + dy * c;
      const rxIso = e.rx * ASPECT;
      const ryIso = e.ry;
      const nx = lx / (rxIso * 1.48);
      const ny = ly / (ryIso * 1.65);
      const r2 = nx * nx + ny * ny;
      if (r2 >= 1.0) continue;
      const r = Math.sqrt(r2);
      // Full 1.0 plateau inside the eye sclera (r <= 0.68) so eyelids squeeze 100% of white sclera shut,
      // tapering smoothly to 0 across the surrounding eyelid skin (0.68..1.0)
      const w = r <= 0.68 ? 1.0 : (1.0 - blinkSmoothstep(0.68, 1.0, r));
      const lyClose = ryIso * (e.closeBias || 0.14);
      const scaleY = 1.0 - 0.94 * narrowAmt * w;
      const lyNew = lyClose + (ly - lyClose) * scaleY;
      const dxNew = lx * c - lyNew * s;
      const dyNew = lx * s + lyNew * c;
      nu = e.cx + dxNew / ASPECT;
      nv = e.cy + dyNew;
    }
    return [nu, nv];
  }

  // Vertically narrows each iris along its local tilted axis + applies subtle living gaze tracking
  function deformIrisBlinkAndGaze(u, v, eyeRig, blend, gazeX, gazeY) {
    if (!eyeRig) return [u, v];
    const eyes = eyeRig.eyes;
    // Assign each vertex strictly to its nearest eye (zero cross-talk between left/right eye)
    let bestEye = eyes[0];
    let bestD2 = Infinity;
    for (let i = 0; i < eyes.length; i++) {
      const dx = (u - eyes[i].cx) * ASPECT;
      const dy = v - eyes[i].cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) { bestD2 = d2; bestEye = eyes[i]; }
    }
    const c = Math.cos(eyeRig.tilt);
    const s = Math.sin(eyeRig.tilt);
    const dx = (u - bestEye.cx) * ASPECT;
    const dy = v - bestEye.cy;
    const lx =  dx * c + dy * s;
    const ly = -dx * s + dy * c;
    const lyClose = bestEye.ry * (bestEye.closeBias || 0.14);
    const openKeep = 1.0 - blend.narrow;
    const lxNew = lx + (gazeX || 0) * openKeep;
    const lyNew = lyClose + (ly - lyClose) * blend.irisScaleY + (gazeY || 0) * openKeep;
    const dxNew = lxNew * c - lyNew * s;
    const dyNew = lxNew * s + lyNew * c;
    return [bestEye.cx + dxNew / ASPECT, bestEye.cy + dyNew];
  }

  // Pixel-locked closed-eye lid transform (keeps hair/skin feathering 100% aligned during fade-in/fade-out)
  function deformBlinkLidSettle(u, v, eyeRig, blend) {
    if (!eyeRig || (Math.abs(blend.blinkScaleY - 1.0) < 0.001 && Math.abs(blend.blinkLift) < 0.0001)) {
      return [u, v];
    }
    return [u, v];
  }

  // Anatomical upper-eyelid coupling: glancing slightly down gently relaxes the lid; looking up widens subtly
  function computeLidFollow(gazeY, enabled = true) {
    if (!enabled) return 0;
    const norm = Math.max(-1, Math.min(1, (Number(gazeY) || 0) / 0.0017));
    return norm > 0 ? norm * 0.085 : norm * 0.030;
  }

  // Expressive cozy eye reaction while holding or petting a character (feeds seamlessly into narrow-first blink blend)
  function computePettingEyeClose(holdVal, petLevel) {
    const h = Math.max(0, Math.min(1, Number(holdVal) || 0));
    const p = Math.max(0, Math.min(1, Number(petLevel) || 0));
    if (h <= 0.001 && p <= 0.001) return 0;
    // Calm hold gives a warm affectionate soft squint (~0.22); stroking/petting deepens smoothly into blissful closed eyes
    return Math.max(0, Math.min(0.96, h * 0.22 + p * 0.78));
  }

  // Strictly clamps per-eye gaze offset inside anatomical sclera ellipse so irises never clip out of the eye socket
  function clampGazeOffset(gx, gy) {
    const maxX = 0.0028, maxY = 0.0017;
    const nx = (Number(gx) || 0) / maxX;
    const ny = (Number(gy) || 0) / maxY;
    const r = Math.hypot(nx, ny);
    if (r <= 1.0) return [nx * maxX, ny * maxY];
    return [(nx / r) * maxX, (ny / r) * maxY];
  }

  // Merges automatic blink, affectionate petting eye-close, and subtle anatomical lid-follow cleanly
  function combineBlinkAndExpression(autoBlink, petClose, lidFollow) {
    const baseVal = Math.max(
      Math.max(0, Math.min(1, Number(autoBlink) || 0)),
      Math.max(0, Math.min(1, Number(petClose) || 0))
    );
    const blend = computeBlinkBlend(baseVal);
    const follow = Math.max(-0.04, Math.min(0.10, Number(lidFollow) || 0));
    const headNarrow = Math.max(0, Math.min(1.0, blend.headNarrow + follow * (1.0 - blend.headNarrow)));
    return { ...blend, headNarrow };
  }

  // Unified traveling room breeze flowing from the upper-right window toward left vines & character hair
  function computeUnifiedBreeze(t, energy = 0, gustBoost = 0) {
    const time = Number(t) || 0;
    const e = Math.max(0, Math.min(1.5, Number(energy) || 0));
    const gBoost = Math.max(-0.5, Math.min(1.2, Number(gustBoost) || 0));
    const baseGust = 0.52 + 0.30 * Math.sin(time * 0.43) + 0.18 * Math.sin(time * 0.97 + 1.4) + e * 0.32 + gBoost * 0.55;
    const gust = Math.max(0.10, Math.min(1.65, baseGust));
    return {
      gust,
      waveAt: (u) => {
        const uu = Math.max(0, Math.min(1, Number(u) || 0));
        // Traveling breeze phase propagates right-to-left (+uu * 4.2 + time * 1.18)
        const primary = Math.sin(time * 1.18 + uu * 4.2);
        const flutter = Math.sin(time * 2.55 + uu * 11.5 + 0.8) * 0.32;
        return (primary + flutter) * gust;
      }
    };
  }

  // Collar-locked subtle 2.5D head tilt around the calibrated neck pivot (strictly clamped to prevent collar seams)
  function computeHeadNeckTilt(baseSway, mouseX, holdVal, petDx, springScale = 1.0) {
    const s = Math.max(0, Math.min(1.6, Number(springScale) || 0));
    const h = Math.max(0, Math.min(1, Number(holdVal) || 0));
    const mx = Math.max(-1, Math.min(1, Number(mouseX) || 0));
    const pdx = Math.max(-1, Math.min(1, Number(petDx) || 0));
    const raw = ((Number(baseSway) || 0) * 0.011 + mx * 0.0085 + h * (pdx * 0.024 + 0.004)) * s;
    return Math.max(-0.036, Math.min(0.036, raw));
  }

  // Volume-preserving elastic marshmallow squish for Cinnamoroll plushie
  function computePlushSquish(breath, bass, holdVal, springVal, t) {
    const b = Math.max(0, Math.min(1.5, Number(breath) || 0));
    const bs = Math.max(0, Math.min(1.5, Number(bass) || 0));
    const h = Math.max(0, Math.min(1, Number(holdVal) || 0));
    const sp = Math.max(-0.15, Math.min(0.18, Number(springVal) || 0));
    const rawSq = bs * 0.028 + b * 0.012 + h * (0.024 + Math.sin((Number(t) || 0) * 3.4) * 0.012) + sp * 0.085;
    const sq = Math.max(-0.055, Math.min(0.085, rawSq));
    return {
      sx: 1.0 + sq,
      sy: 1.0 - sq * 0.85,
      rot: Math.sin((Number(t) || 0) * 1.48 + 0.6) * 0.018 * Math.min(1.2, b + 0.35) + h * Math.sin((Number(t) || 0) * 2.8) * 0.024
    };
  }

  // Foreground prop click hit-testing (bottom-left headphones & bottom-right laptop corners only)
  function hitTestForegroundProp(u, v) {
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    if (u <= 0.165 && v >= 0.745) return 'headphones';
    if (u >= 0.795 && v >= 0.655) return 'laptop';
    return null;
  }

  // Living twilight/moonlight window sky modulation factor
  function computeWindowLightIntensity(t, nightVal, highEnv) {
    const n = Math.max(0, Math.min(1, Number(nightVal) || 0));
    const hi = Math.max(0, Math.min(1.5, Number(highEnv) || 0));
    const shimmer = 0.72 + 0.28 * Math.sin((Number(t) || 0) * 0.65);
    return Math.max(0, Math.min(1.45, (0.48 + n * 0.42 + hi * 0.24) * shimmer));
  }

  // Luminous glowing-eyes intensity when background (slot 0) lyric dims the characters into silhouettes.
  // Scales cleanly to 0 when the character blinks shut so glow never floats over closed eyelids.
  function computeBgLyricEyeGlow(bgDim, blinkAlpha, audioPulse = 0, glowCfg = 1.0) {
    const dim = Math.max(0, Math.min(1, Number(bgDim) || 0));
    const openMask = Math.max(0, Math.min(1, 1.0 - (Number(blinkAlpha) || 0)));
    const pulse = Math.max(0, Math.min(1.5, Number(audioPulse) || 0));
    const g = Math.max(0.2, Math.min(1.8, Number(glowCfg) || 0));
    if (dim <= 0.002 || openMask <= 0.002) {
      return { shaderGlow: 0, auraAlpha: 0, auraScale: 1.0 };
    }
    const easedDim = dim * dim * (3 - 2 * dim);
    const shaderGlow = Math.min(1.65, easedDim * (0.92 + pulse * 0.42) * openMask * Math.min(1.35, 0.72 + g * 0.35));
    const auraAlpha  = Math.min(0.92, easedDim * (0.56 + pulse * 0.30) * openMask * Math.min(1.35, g));
    const auraScale  = 1.0 + easedDim * 0.16 + pulse * 0.24;
    return { shaderGlow, auraAlpha, auraScale };
  }

  // Audio-reactive multi-ring neon glow intensity & palette for towering Slot 0 background lyrics
  function computeBgLyricNeonGlow(bgDim, audioPulse = 0, dropIntensity = 0, glowCfg = 1.0, isNight = false, specialFx = 'normal') {
    const dim = Math.max(0, Math.min(1, Number(bgDim) || 0));
    const pulse = Math.max(0, Math.min(1.5, Number(audioPulse) || 0));
    const drop = Math.max(0, Math.min(1.2, Number(dropIntensity) || 0));
    const g = Math.max(0, Math.min(2.0, Number(glowCfg) || 0));
    const fx = String(specialFx || 'normal');
    let tint = isNight ? [0.34, 0.78, 1.0] : [0.92, 0.42, 1.0];
    if (fx === 'occult') tint = [0.56, 0.82, 1.0];
    else if (fx === 'censor') tint = [1.0, 0.28, 0.62];
    else if (fx === 'glitch') tint = [0.34, 0.90, 1.0];
    if (dim <= 0.002 || g <= 0.01) {
      return { bloomIntensity: 0, coreBoost: 0, rimAlpha: 0, roomBacklight: 0, tint };
    }
    const easedDim = dim * dim * (3 - 2 * dim);
    const bloomIntensity = Math.min(1.85, easedDim * (0.86 + pulse * 0.44 + drop * 0.36) * Math.min(1.45, 0.42 + g * 0.68));
    const coreBoost      = Math.min(1.35, easedDim * (0.62 + pulse * 0.32 + drop * 0.24) * Math.min(1.35, 0.48 + g * 0.52));
    const rimAlpha       = Math.min(0.95, easedDim * (0.58 + pulse * 0.22 + drop * 0.16) * Math.min(1.30, 0.55 + g * 0.45));
    const roomBacklight  = Math.min(0.85, easedDim * (0.28 + pulse * 0.22 + drop * 0.18) * Math.min(1.30, g));
    return { bloomIntensity, coreBoost, rimAlpha, roomBacklight, tint };
  }

  // Exact inverse of POST_FS optical fisheye barrel warp:
  // maps an unwarped scene NDC point (ndcX, ndcY) to the exact screen NDC where POST_FS displays it.
  function projectNdcThroughFisheye(ndcX, ndcY, fishK, aspect = ASPECT) {
    const k = Number(fishK) || 0;
    if (k <= 0.0001) return [ndcX, ndcY];
    const asp = aspect > 0.1 ? aspect : ASPECT;
    const maxR2 = 0.25 * (asp * asp + 1.0);
    const zoom = 1.0 / (1.0 + k * maxR2);
    const wx = ndcX * 0.5 * asp;
    const wy = ndcY * 0.5;
    const rw = Math.hypot(wx, wy);
    if (rw < 1e-7) {
      const invZ = 1.0 / zoom;
      return [ndcX * invZ, ndcY * invZ];
    }
    const target = rw / zoom;
    let rp = Math.min(target, Math.sqrt(maxR2) * 1.25);
    for (let i = 0; i < 6; i++) {
      const f = rp + k * rp * rp * rp - target;
      const df = 1.0 + 3.0 * k * rp * rp;
      rp -= f / df;
    }
    const ratio = rp / rw;
    return [ndcX * ratio, ndcY * ratio];
  }

  // Adaptive 5-band audio intelligence engine (AGC + spectral-flux kick/snare/hi-hat onsets + chorus drop + stereo pan)
  function stepAdaptiveAudioEngine(state, rawBands, dt) {
    const d = Math.max(0.001, Math.min(0.1, Number(dt) || 0.016));
    const follow = (cur, target, atk, rel) => cur + (target - cur) * (1 - Math.exp(-d * (target > cur ? atk : rel)));
    const rSub   = Math.max(0, Math.min(1.5, Number(rawBands && rawBands.sub) || 0));
    const rBass  = Math.max(0, Math.min(1.5, Number(rawBands && rawBands.bass) || 0));
    const rMid   = Math.max(0, Math.min(1.5, Number(rawBands && rawBands.mid) || 0));
    const rVocal = Math.max(0, Math.min(1.5, Number(rawBands && rawBands.vocal) || 0));
    const rHigh  = Math.max(0, Math.min(1.5, Number(rawBands && rawBands.high) || 0));
    const rL     = Math.max(0, Math.min(1.5, Number(rawBands && rawBands.stereoL) || 0));
    const rR     = Math.max(0, Math.min(1.5, Number(rawBands && rawBands.stereoR) || 0));

    // 1. Adaptive Automatic Gain Control (lifts quiet songs cleanly without amplifying silence floor)
    const rawLevel = rSub * 0.28 + rBass * 0.30 + rMid * 0.20 + rVocal * 0.13 + rHigh * 0.09;
    const prevPeak = Number.isFinite(state.agcPeak) ? state.agcPeak : 0.32;
    state.agcPeak = Math.max(0.22, follow(prevPeak, Math.max(0.22, rawLevel), 14.0, 0.24));
    const activityGate = blinkSmoothstep(0.014, 0.065, rawLevel);
    const targetGain = 1.0 + (Math.min(2.1, Math.max(0.82, 0.72 / state.agcPeak)) - 1.0) * activityGate;
    state.agcGain = follow(Number.isFinite(state.agcGain) ? state.agcGain : 1.0, targetGain, 10.0, 4.0);

    const g = state.agcGain;
    const nSub   = Math.min(1.35, rSub * g);
    const nBass  = Math.min(1.35, rBass * g);
    const nMid   = Math.min(1.35, rMid * g);
    const nVocal = Math.min(1.35, rVocal * g);
    const nHigh  = Math.min(1.35, rHigh * g);

    // 2. Smooth 5-band musical envelopes
    state.subEnv   = follow(state.subEnv   || 0, nSub,   32, 7.5);
    state.bassEnv  = follow(state.bassEnv  || 0, nBass,  28, 8.5);
    state.midEnv   = follow(state.midEnv   || 0, nMid,   24, 9.5);
    state.vocalEnv = follow(state.vocalEnv || 0, nVocal, 20, 8.0);
    state.highEnv  = follow(state.highEnv  || 0, nHigh,  22, 7.0);
    state.energy   = Math.min(1.4, 0.24 * state.subEnv + 0.26 * state.bassEnv + 0.20 * state.midEnv + 0.16 * state.vocalEnv + 0.14 * state.highEnv);

    // 3. Adaptive spectral-flux onset detectors with clean refractory cooldowns
    const lowNow = nSub * 0.56 + nBass * 0.44;
    const prevSubAvg  = state.subAvg  || 0;
    const prevMidAvg  = state.midAvg  || 0;
    const prevHighAvg = state.highAvg || 0;
    const lowFlux  = lowNow - prevSubAvg * 1.14;
    const midFlux  = nMid   - prevMidAvg * 1.15;
    const highFlux = nHigh  - prevHighAvg * 1.18;
    const lowDelta = lowNow - (state.prevBass || 0);
    const midDelta = nMid   - (state.prevMid  || 0);

    state.subAvg  = follow(prevSubAvg,  lowNow, 4.8, 3.6);
    state.midAvg  = follow(prevMidAvg,  nMid,   4.8, 3.6);
    state.highAvg = follow(prevHighAvg, nHigh,  5.5, 4.0);
    state.prevBass = lowNow;
    state.prevMid  = nMid;
    state.prevHigh = nHigh;

    state.kickCd  = Math.max(0, (state.kickCd  || 0) - d);
    state.snareCd = Math.max(0, (state.snareCd || 0) - d);
    state.hatCd   = Math.max(0, (state.hatCd   || 0) - d);
    state.lastKickAge = Math.min(4.0, (state.lastKickAge || 0) + d);

    if (state.kickCd <= 0 && lowNow > 0.17 && (lowFlux > 0.055 || lowDelta > 0.085)) {
      state.kickHit = Math.min(1.0, Math.max(lowFlux * 3.6, lowDelta * 4.2));
      state.kickCd = 0.13;
      if (state.lastKickAge >= 0.27 && state.lastKickAge <= 1.05) {
        const instBpm = 60.0 / state.lastKickAge;
        state.bpmEst = (state.bpmEst || 120) * 0.82 + instBpm * 0.18;
      }
      state.lastKickAge = 0;
    } else {
      state.kickHit = 0;
    }

    if (state.snareCd <= 0 && nMid > 0.16 && (midFlux > 0.052 || midDelta > 0.070)) {
      state.snareHit = Math.min(1.0, Math.max(midFlux * 4.0, midDelta * 4.4));
      state.snareCd = 0.11;
    } else {
      state.snareHit = 0;
    }

    if (state.hatCd <= 0 && nHigh > 0.14 && highFlux > 0.048) {
      state.hatHit = Math.min(1.0, highFlux * 4.6);
      state.hatCd = 0.08;
    } else {
      state.hatHit = 0;
    }

    // 4. Drop / Chorus climax detector (compares live energy against slow track baseline)
    state.longEnergy = follow(state.longEnergy || 0, state.energy, 0.65, 0.42);
    const surge = Math.max(0, (state.energy - state.longEnergy - 0.06) * 2.4);
    const loudFloor = Math.max(0, (state.energy - 0.50) * 1.45);
    const dropTarget = Math.min(1.0, Math.max(surge, loudFloor) * activityGate);
    state.dropIntensity = follow(state.dropIntensity || 0, dropTarget, 6.5, 1.8);

    // 5. Stereo L/R balance & real-time musical drive
    const lrSum = rL + rR;
    const targetPan = lrSum > 0.04 ? Math.max(-1, Math.min(1, (rR - rL) / Math.max(0.12, lrSum))) : 0;
    state.stereoPan = follow(state.stereoPan || 0, targetPan, 12.0, 6.0);
    state.beatPhase = ((state.beatPhase || 0) + d * ((state.bpmEst || 120) / 60.0)) % 1.0;

    const targetDrive = Math.min(1.5, state.subEnv * 0.34 + state.bassEnv * 0.34 + state.energy * 0.32 + state.kickHit * 0.34 + state.dropIntensity * 0.22);
    state.musicDrive = follow(state.musicDrive || 0, targetDrive, 26, 9.0);
    return state;
  }

  // Real-Time Music Section Director (calm / build / peak / drop_show) + Drop Show Choreography + Local Settings Persistence
  function createMusicDirectorState() {
    return {
      section: 'calm',
      shortEnergy: 0,
      longEnergy: 0,
      energySlope: 0,
      onsetRate: 0,
      lyricGapSec: 0,
      calmMix: 1,
      buildTension: 0,
      peakDrive: 0,
      dropShowMix: 0,
      kickFlip: 1,
      kickImpact: 0,
      snareFlash: 0,
      colorIdx: 0
    };
  }

  function stepMusicSectionDirector(dir, audioSnap, lyricSnap, dt, opts = {}) {
    const d = Math.max(0.001, Math.min(0.1, Number(dt) || 0.016));
    const follow = (cur, target, atk, rel) => cur + (target - cur) * (1 - Math.exp(-d * (target > cur ? atk : rel)));
    const enabled = opts.enabled !== false;

    const energy = Math.max(0, Number(audioSnap && audioSnap.energy) || 0);
    const bass   = Math.max(0, Number(audioSnap && audioSnap.bassEnv) || 0);
    const sub    = Math.max(0, Number(audioSnap && audioSnap.subEnv) || 0);
    const kick   = Math.max(0, Number(audioSnap && audioSnap.kickHit) || 0);
    const snare  = Math.max(0, Number(audioSnap && audioSnap.snareHit) || 0);
    const hat    = Math.max(0, Number(audioSnap && audioSnap.hatHit) || 0);
    const drop   = Math.max(0, Number(audioSnap && audioSnap.dropIntensity) || 0);
    const activeAudio = Boolean((audioSnap && audioSnap.playing) || energy > 0.045);

    if (!enabled || !activeAudio) {
      dir.shortEnergy  = follow(dir.shortEnergy || 0, 0, 4, 3);
      dir.longEnergy   = follow(dir.longEnergy  || 0, 0, 2, 1.2);
      dir.energySlope  = 0;
      dir.onsetRate    = follow(dir.onsetRate   || 0, 0, 4, 3);
      dir.calmMix      = follow(dir.calmMix     ?? 1, 1, 3.2, 3.2);
      dir.buildTension = follow(dir.buildTension || 0, 0, 4, 3.6);
      dir.peakDrive    = follow(dir.peakDrive   || 0, 0, 4, 3.6);
      dir.dropShowMix  = follow(dir.dropShowMix || 0, 0, 4, 3.2);
      dir.kickImpact   = Math.max(0, (dir.kickImpact || 0) * Math.exp(-d * 8.0));
      dir.snareFlash   = Math.max(0, (dir.snareFlash || 0) * Math.exp(-d * 9.0));
      dir.section      = 'calm';
      return dir;
    }

    dir.shortEnergy = follow(dir.shortEnergy || 0, energy, 5.0, 2.8);
    dir.longEnergy  = follow(dir.longEnergy  || 0, energy, 0.55, 0.38);
    dir.energySlope = dir.shortEnergy - dir.longEnergy;

    const onsetPulse = kick * 1.15 + snare * 0.95 + hat * 0.55;
    dir.onsetRate = Math.min(2.0, (dir.onsetRate || 0) * Math.exp(-d * 1.65) + onsetPulse * 0.42);

    if (kick > 0.22) {
      dir.kickFlip = -(dir.kickFlip || 1);
      dir.kickImpact = Math.min(1.25, Math.max(dir.kickImpact || 0, kick * 0.95) + kick * 0.25);
    } else {
      dir.kickImpact = (dir.kickImpact || 0) * Math.exp(-d * 7.2);
    }

    if (snare > 0.30) {
      dir.snareFlash = Math.min(1.0, Math.max(dir.snareFlash || 0, snare * 0.90));
      dir.colorIdx = ((dir.colorIdx || 0) + 1) % 3;
    } else {
      dir.snareFlash = (dir.snareFlash || 0) * Math.exp(-d * 8.5);
    }

    const hasLyric = Boolean(lyricSnap && lyricSnap.hasLyric);
    const isWhisper = Boolean(lyricSnap && lyricSnap.isWhisper);
    const isShortBg = Boolean(lyricSnap && lyricSnap.isShortBg);
    const hasLyricsLoaded = Boolean(lyricSnap && lyricSnap.hasLyricsLoaded);

    if (hasLyric) {
      dir.lyricGapSec = 0;
    } else {
      dir.lyricGapSec = Math.min(30, (dir.lyricGapSec || 0) + d);
    }

    const lowPower = sub * 0.52 + bass * 0.48;
    const isInstrumentalBreak = !hasLyric && (dir.lyricGapSec >= 0.48 || !hasLyricsLoaded);
    const heavyDropEnergy = (drop > 0.28 || energy > 0.42 || lowPower > 0.44 || dir.onsetRate > 0.52);

    let dropTarget = 0;
    if (isInstrumentalBreak && heavyDropEnergy) {
      dropTarget = Math.min(1.0, 0.45 + drop * 0.65 + Math.max(0, energy - 0.36) * 0.85 + Math.min(0.35, dir.onsetRate * 0.28));
    } else if (drop > 0.58 && energy > 0.54 && !isShortBg) {
      dropTarget = Math.min(0.62, (drop - 0.48) * 1.35 + Math.max(0, dir.onsetRate - 0.55) * 0.25);
    }

    let buildTarget = dropTarget < 0.32
      ? Math.min(1.0, Math.max(0, dir.energySlope - 0.035) * 3.8 + Math.max(0, dir.onsetRate - 0.32) * 0.42 * (energy < 0.52 ? 1 : 0.35))
      : 0;

    let peakTarget = (hasLyric && !isWhisper && (energy > 0.38 || drop > 0.28))
      ? Math.min(1.0, Math.max(0, energy - 0.30) * 1.45 + drop * 0.55)
      : (dropTarget > 0.35 ? dropTarget * 0.65 : 0);

    let calmTarget = (dropTarget < 0.15 && peakTarget < 0.28)
      ? Math.min(1.0, Math.max(0, 1.0 - energy * 1.9) + (isWhisper ? 0.38 : 0))
      : 0;

    const sSnap = (opts && opts.structureSnap && opts.structureSnap.active) ? opts.structureSnap : null;
    if (sSnap) {
      if (sSnap.isDrumMute) {
        dropTarget *= 0.16;
        peakTarget *= 0.40;
        calmTarget = Math.max(calmTarget, 0.78);
      } else if (sSnap.isDrop) {
        dropTarget = Math.max(dropTarget, Math.min(1.0, 0.56 + energy * 0.42 + drop * 0.25));
      } else if (sSnap.isBuild) {
        buildTarget = Math.max(buildTarget, 0.62);
      } else if (sSnap.isSubVerse) {
        peakTarget = Math.max(peakTarget, 0.42);
      }
      if (sSnap.nextSection && sSnap.nextSection.type === 'drop' && sSnap.timeToNext <= 1.25) {
        buildTarget = Math.max(buildTarget, 0.75);
      }
    }

    dir.dropShowMix  = follow(dir.dropShowMix  || 0, dropTarget,  3.8, 2.2);
    dir.buildTension = follow(dir.buildTension || 0, buildTarget, 2.8, 2.4);
    dir.peakDrive    = follow(dir.peakDrive    || 0, peakTarget,  4.2, 2.5);
    dir.calmMix      = follow(dir.calmMix      ?? 1, calmTarget,  2.5, 3.2);
    dir.drumMuteMix  = follow(dir.drumMuteMix  || 0, (sSnap && sSnap.isDrumMute) ? 1.0 : 0.0, 5.2, 4.2);

    if (sSnap && sSnap.isDrumMute && dir.drumMuteMix >= 0.42) dir.section = 'im_drum';
    else if (dir.dropShowMix >= 0.35) dir.section = 'drop_show';
    else if (dir.peakDrive >= 0.40) dir.section = 'peak';
    else if (dir.buildTension >= 0.32) dir.section = 'build';
    else dir.section = 'calm';

    return dir;
  }

  function computeDropShowVisuals(dir, audioSnap, timeSec, holdProgress = 0, reducedMotion = false, intensity = 1.0) {
    const t = Number(timeSec) || 0;
    const holdDamp = Math.max(0.15, 1.0 - Math.max(0, Math.min(1, Number(holdProgress) || 0)) * 0.85);
    const inten = Math.max(0, Math.min(1.5, Number(intensity) || 0)) * holdDamp;

    const dropMix = Math.max(0, Math.min(1, Number(dir && dir.dropShowMix) || 0));
    const build   = Math.max(0, Math.min(1, Number(dir && dir.buildTension) || 0));
    const peak    = Math.max(0, Math.min(1, Number(dir && dir.peakDrive) || 0));
    const calm    = Math.max(0, Math.min(1, Number(dir && dir.calmMix) || 0));
    const kickImp = Math.max(0, Math.min(1.25, Number(dir && dir.kickImpact) || 0));
    const snareFl = Math.max(0, Math.min(1.0, Number(dir && dir.snareFlash) || 0));
    const kFlip   = (dir && dir.kickFlip) ? dir.kickFlip : 1;
    const pan     = Math.max(-1, Math.min(1, Number(audioSnap && audioSnap.stereoPan) || 0));

    const palettes = ['125, 211, 252', '192, 132, 252', '244, 114, 182'];
    const secPalettes = ['192, 132, 252', '244, 114, 182', '125, 211, 252'];
    const cIdx = Math.abs(Math.floor(Number(dir && dir.colorIdx) || 0)) % palettes.length;

    if (reducedMotion || inten <= 0.001) {
      return {
        camZoom: 0,
        camRoll: 0,
        camOffX: 0,
        camOffY: 0,
        fisheyeBoost: 0,
        beamAlpha: 0,
        beamSweep: 0,
        roomBacklightBoost: Math.min(0.18, dropMix * 0.16 * inten),
        eyeGlowBoost: Math.min(0.45, (dropMix * 0.35 + peak * 0.15) * inten),
        chromaMult: 1.0 - calm * 0.25,
        raysBoost: Math.min(0.20, dropMix * 0.16 * inten),
        glitchBoost: 0,
        particleSpeedMult: 1.0,
        primaryRgb: palettes[cIdx],
        secondaryRgb: secPalettes[cIdx]
      };
    }

    // Smooth bounded camera choreography (strictly clamped to preserve viewport borders)
    const rawZoom = (build * 0.018 + dropMix * (0.022 + kickImp * 0.032) + peak * 0.008) * inten;
    const camZoom = Math.max(0, Math.min(0.075, rawZoom));
    const rawRoll = (dropMix * (kFlip * kickImp * 0.012 + Math.sin(t * 1.75) * 0.0065) + peak * Math.sin(t * 1.1) * 0.0025) * inten;
    const camRoll = Math.max(-0.016, Math.min(0.016, rawRoll));
    const camOffX = Math.max(-0.028, Math.min(0.028, (dropMix * Math.sin(t * 1.25) * 0.022 + pan * dropMix * 0.008) * inten));
    const camOffY = Math.max(-0.016, Math.min(0.016, (dropMix * Math.sin(t * 2.50) * 0.011 - build * 0.005) * inten));
    const fisheyeBoost = Math.max(0, Math.min(0.42, (build * 0.12 + dropMix * (0.20 + kickImp * 0.18)) * inten));

    // Clean atmospheric post-FX modulation (zero downward club spotlights or stage cones)
    const beamAlpha = 0;
    const beamSweep = 0;
    const roomBacklightBoost = Math.max(0, Math.min(0.52, (dropMix * 0.30 + snareFl * dropMix * 0.22 + peak * 0.10) * inten));
    const eyeGlowBoost = Math.max(0, Math.min(0.82, (dropMix * 0.62 + peak * 0.24 + build * 0.12) * inten));
    const chromaMult = Math.max(0.55, Math.min(1.65, 1.0 - calm * 0.38 + build * 0.12 + peak * 0.22 + dropMix * 0.42 * inten));
    const raysBoost = Math.max(0, Math.min(0.45, (dropMix * 0.28 + build * 0.10 + peak * 0.12) * inten));
    const glitchBoost = Math.max(0, Math.min(0.58, (dropMix * (0.28 + snareFl * 0.32) - calm * 0.25) * inten));
    const particleSpeedMult = 1.0 + build * 0.65 + peak * 0.45 + dropMix * 1.45 * inten;

    return {
      camZoom,
      camRoll,
      camOffX,
      camOffY,
      fisheyeBoost,
      beamAlpha,
      beamSweep,
      roomBacklightBoost,
      eyeGlowBoost,
      chromaMult,
      raysBoost,
      glitchBoost,
      particleSpeedMult,
      primaryRgb: palettes[cIdx],
      secondaryRgb: secPalettes[cIdx]
    };
  }

  const SETTINGS_STORAGE_KEY = 'knr:settings:v1';
  const SETTINGS_SCHEMA = {
    parallax:          { type: 'number', min: 0, max: 2 },
    audio:             { type: 'number', min: 0, max: 2.5 },
    spring:            { type: 'number', min: 0.3, max: 2 },
    hair:              { type: 'number', min: 0, max: 2 },
    breath:            { type: 'number', min: 0, max: 2 },
    glow:              { type: 'number', min: 0, max: 2 },
    bgFg:              { type: 'number', min: 0, max: 2 },
    glitchThresh:      { type: 'number', min: 0.2, max: 0.95 },
    shadow:            { type: 'number', min: 0, max: 2 },
    shadowSoft:        { type: 'number', min: 0.3, max: 2 },
    shadows:           { type: 'boolean' },
    volume:            { type: 'number', min: 0, max: 1 },
    autoCam:           { type: 'boolean' },
    particles:         { type: 'boolean' },
    filtersMaster:     { type: 'boolean' },
    nightTheme:        { type: 'boolean' },
    musicPunch:        { type: 'number', min: 0, max: 2 },
    showLyrics:        { type: 'boolean' },
    lyricBehind:       { type: 'boolean' },
    lyricOffsetMs:     { type: 'number', min: -1000, max: 1000 },
    lyricScale:        { type: 'number', min: 0.7, max: 2.0 },
    fxFisheye:         { type: 'number', min: 0, max: 1.5 },
    fxChroma:          { type: 'number', min: 0, max: 2 },
    fxRays:            { type: 'number', min: 0, max: 2 },
    fxGlitch:          { type: 'number', min: 0, max: 2 },
    fxDetail:          { type: 'number', min: 0, max: 1 },
    fxGrade:           { type: 'number', min: 0, max: 2 },
    fxGrain:           { type: 'number', min: 0, max: 2 },
    blinkSpeed:        { type: 'number', min: 0.4, max: 2 },
    eyeLife:           { type: 'boolean' },
    autoDirector:      { type: 'boolean' },
    dropShowIntensity: { type: 'number', min: 0, max: 1.5 },
    timeMode:          { type: 'enum', values: ['auto', 'dawn', 'day', 'dusk', 'night'] },
    weatherMode:       { type: 'enum', values: ['clear', 'rain', 'snow', 'sakura'] },
    weatherIntensity:  { type: 'number', min: 0, max: 1.5 },
    showCornerClock:   { type: 'boolean' },
    bpmStereoGroove:   { type: 'boolean' },
    splitSubLyrics:    { type: 'boolean' },
    cinemaMode:        { type: 'boolean' },
    cinemaScope:       { type: 'boolean' },
    cinemaShotMode:    { type: 'enum', values: ['auto', 'wide', 'portrait_left', 'hero_center', 'portrait_right', 'dutch_drift'] },
    triggerSens:       { type: 'number', min: 0.5, max: 1.8 },
    trigSub:           { type: 'boolean' },
    trigBass:          { type: 'boolean' },
    trigVocal:         { type: 'boolean' },
    trigAir:           { type: 'boolean' },
    fxSketch:          { type: 'number', min: 0, max: 1 },
    fxMotionBlur:      { type: 'number', min: 0, max: 2 },
    fxCinematic:       { type: 'number', min: 0, max: 2 },
    fxMist:            { type: 'number', min: 0, max: 1.5 },
    fxRainGlass:       { type: 'number', min: 0, max: 1.5 },
    fxFurSheen:        { type: 'number', min: 0, max: 1.5 },
    fxEyeCatch:        { type: 'number', min: 0, max: 1.5 },
    fxLapBounce:       { type: 'number', min: 0, max: 1.5 },
    fxDropCrt:         { type: 'number', min: 0, max: 1.5 },
    fxDof:             { type: 'number', min: 0, max: 2 },
    fxRimLight:        { type: 'number', min: 0, max: 2 },
    shotMode: { type: 'number', min: 0, max: 3 },
    shiroAct: { type: 'number', min: 0, max: 1 },
    reiAct: { type: 'number', min: 0, max: 1 },
    prismRoom: { type: 'number', min: 0, max: 1 },
    cinWeather: { type: 'enum', values: ['auto','rain','snow','fog','clear'] },
    mvMode: { type: 'boolean' },
    wordAccent: { type: 'number', min: 0, max: 1 },
    wordTrail: { type: 'number', min: 0, max: 1 },
    fxAurora:          { type: 'number', min: 0, max: 1 },
    fxDepthAtmos:      { type: 'number', min: 0, max: 2 },
    dofFocusMode:      { type: 'enum', values: ['auto', 'bg', 'chars', 'hero', 'fg'] },
    cinemaLook:        { type: 'enum', values: ['anime', 'kodak', 'fuji', 'noir', 'velvet', 'cyber', 'golden'] },
    verseEnv:          { type: 'boolean' },
    ambientEnabled:    { type: 'boolean' },
    ambientVolume:     { type: 'number', min: 0, max: 1 },
    ambientAutoWeather:{ type: 'boolean' },
    ambientRain:       { type: 'boolean' },
    ambientWind:       { type: 'boolean' },
    ambientPurr:       { type: 'boolean' },
    ambientVinyl:      { type: 'boolean' }
  };

  function serializeUserSettings(cfgObj, extras = {}) {
    const outCfg = {};
    for (const [k, rule] of Object.entries(SETTINGS_SCHEMA)) {
      if (!cfgObj || !(k in cfgObj)) continue;
      if (rule.type === 'boolean') outCfg[k] = Boolean(cfgObj[k]);
      else if (rule.type === 'number' && Number.isFinite(Number(cfgObj[k]))) {
        outCfg[k] = Math.max(rule.min, Math.min(rule.max, Number(cfgObj[k])));
      } else if (rule.type === 'enum' && typeof cfgObj[k] === 'string' && rule.values.includes(cfgObj[k])) {
        outCfg[k] = cfgObj[k];
      }
    }
    const cleanOffsets = {};
    if (extras.trackOffsets && typeof extras.trackOffsets === 'object') {
      const entries = Object.entries(extras.trackOffsets).slice(-30);
      for (const [tk, off] of entries) {
        if (typeof tk === 'string' && tk.trim() && Number.isFinite(Number(off))) {
          cleanOffsets[tk.trim().slice(0, 120)] = Math.round(Math.max(-1000, Math.min(1000, Number(off))));
        }
      }
    }
    const cleanLayers = {};
    if (extras.layerVisible && typeof extras.layerVisible === 'object') {
      for (const [lid, vis] of Object.entries(extras.layerVisible)) {
        if (typeof vis === 'boolean') cleanLayers[lid] = vis;
      }
    }
    return JSON.stringify({
      v: 1,
      cfg: outCfg,
      layerVisible: cleanLayers,
      activeBuiltinTrackId: typeof extras.activeBuiltinTrackId === 'string' ? extras.activeBuiltinTrackId : 'livelearn',
      activeMotionPreset: typeof extras.activeMotionPreset === 'string' ? extras.activeMotionPreset : 'balanced',
      activeFxPreset: typeof extras.activeFxPreset === 'string' ? extras.activeFxPreset : 'aurora',
      trackOffsets: cleanOffsets
    });
  }

  function deserializeUserSettings(rawJson, defaultCfg = {}) {
    const safeCfg = { ...defaultCfg };
    const result = {
      ok: false,
      cfg: safeCfg,
      layerVisible: {},
      activeBuiltinTrackId: null,
      activeMotionPreset: null,
      activeFxPreset: null,
      trackOffsets: {}
    };
    if (!rawJson || typeof rawJson !== 'string') return result;
    let parsed;
    try { parsed = JSON.parse(rawJson); } catch (_) { return result; }
    if (!parsed || typeof parsed !== 'object' || parsed.v !== 1) return result;

    if (parsed.cfg && typeof parsed.cfg === 'object') {
      for (const [k, rule] of Object.entries(SETTINGS_SCHEMA)) {
        if (!(k in parsed.cfg)) continue;
        const val = parsed.cfg[k];
        if (rule.type === 'boolean' && typeof val === 'boolean') {
          safeCfg[k] = val;
        } else if (rule.type === 'number' && typeof val === 'number' && Number.isFinite(val)) {
          safeCfg[k] = Math.max(rule.min, Math.min(rule.max, val));
        } else if (rule.type === 'enum' && typeof val === 'string' && rule.values.includes(val)) {
          safeCfg[k] = val;
        }
      }
    }
    if (parsed.layerVisible && typeof parsed.layerVisible === 'object') {
      for (const [lid, vis] of Object.entries(parsed.layerVisible)) {
        if (typeof vis === 'boolean') result.layerVisible[lid] = vis;
      }
    }
    if (typeof parsed.activeBuiltinTrackId === 'string' && parsed.activeBuiltinTrackId) {
      result.activeBuiltinTrackId = parsed.activeBuiltinTrackId;
    }
    if (typeof parsed.activeMotionPreset === 'string' && ['chill', 'balanced', 'hyper'].includes(parsed.activeMotionPreset)) {
      result.activeMotionPreset = parsed.activeMotionPreset;
    }
    if (typeof parsed.activeFxPreset === 'string' && ['clean', 'night', 'aurora', 'cinematic', 'breakcore', 'sketch'].includes(parsed.activeFxPreset)) {
      result.activeFxPreset = parsed.activeFxPreset;
      // A saved look from before Aurora should retain its original lighting.
      if (parsed.activeFxPreset !== 'aurora' && parsed.cfg?.fxAurora === undefined) safeCfg.fxAurora = 0;
    }
    if (parsed.trackOffsets && typeof parsed.trackOffsets === 'object') {
      for (const [tk, off] of Object.entries(parsed.trackOffsets).slice(-30)) {
        if (typeof tk === 'string' && tk.trim() && typeof off === 'number' && Number.isFinite(off)) {
          result.trackOffsets[tk.trim().slice(0, 120)] = Math.round(Math.max(-1000, Math.min(1000, off)));
        }
      }
    }
    result.ok = true;
    return result;
  }

  // Real-Time 24h Circadian Sky & Room Lighting Solver + Parallax-Locked Window Weather Engine
  const CIRCADIAN_STOPS = [
    { h: 0.0,  phase: 'night', label: 'Đêm khuya', nightFactor: 1.00, starVis: 1.00, sky: [0.46, 0.62, 1.04], ray: [0.46, 0.68, 1.00], shadow: [0.58, 0.70, 1.06], hi: [0.84, 0.92, 1.12], winRgb: [147, 197, 253], dustRgb: [196, 224, 255] },
    { h: 4.5,  phase: 'night', label: 'Đêm khuya', nightFactor: 0.96, starVis: 0.92, sky: [0.52, 0.64, 1.04], ray: [0.50, 0.68, 1.00], shadow: [0.62, 0.72, 1.06], hi: [0.86, 0.92, 1.10], winRgb: [154, 194, 252], dustRgb: [204, 222, 255] },
    { h: 6.25, phase: 'dawn',  label: 'Bình minh', nightFactor: 0.16, starVis: 0.14, sky: [1.06, 0.80, 0.70], ray: [1.00, 0.78, 0.58], shadow: [0.92, 0.86, 1.04], hi: [1.06, 0.94, 0.92], winRgb: [253, 186, 116], dustRgb: [254, 215, 170] },
    { h: 8.5,  phase: 'day',   label: 'Ban ngày',  nightFactor: 0.00, starVis: 0.00, sky: [0.86, 0.96, 1.08], ray: [0.92, 0.96, 1.04], shadow: [0.94, 0.96, 1.06], hi: [1.03, 1.01, 1.02], winRgb: [186, 230, 253], dustRgb: [226, 238, 255] },
    { h: 15.5, phase: 'day',   label: 'Ban ngày',  nightFactor: 0.00, starVis: 0.00, sky: [0.90, 0.95, 1.06], ray: [0.96, 0.94, 1.02], shadow: [0.94, 0.95, 1.06], hi: [1.04, 1.00, 1.02], winRgb: [196, 228, 253], dustRgb: [232, 236, 255] },
    { h: 18.0, phase: 'dusk',  label: 'Hoàng hôn', nightFactor: 0.36, starVis: 0.28, sky: [1.04, 0.66, 0.86], ray: [1.00, 0.64, 0.72], shadow: [0.84, 0.72, 1.05], hi: [1.08, 0.88, 0.94], winRgb: [244, 148, 172], dustRgb: [253, 186, 160] },
    { h: 20.5, phase: 'night', label: 'Đêm khuya', nightFactor: 0.96, starVis: 0.94, sky: [0.48, 0.64, 1.04], ray: [0.48, 0.68, 1.00], shadow: [0.60, 0.71, 1.06], hi: [0.85, 0.92, 1.12], winRgb: [147, 197, 253], dustRgb: [196, 224, 255] },
    { h: 24.0, phase: 'night', label: 'Đêm khuya', nightFactor: 1.00, starVis: 1.00, sky: [0.46, 0.62, 1.04], ray: [0.46, 0.68, 1.00], shadow: [0.58, 0.70, 1.06], hi: [0.84, 0.92, 1.12], winRgb: [147, 197, 253], dustRgb: [196, 224, 255] }
  ];
  const MANUAL_TIME_HOURS = { dawn: 6.25, day: 12.5, dusk: 18.0, night: 23.0 };
  const WEATHER_LABELS = { clear: 'Quang đãng', rain: 'Mưa rơi', snow: 'Tuyết rơi', sakura: 'Hoa anh đào' };

  function computeCircadianAtmosphere(hourFloat, timeMode = 'auto') {
    const mode = (typeof timeMode === 'string' && timeMode in MANUAL_TIME_HOURS) ? timeMode : 'auto';
    const rawH = mode === 'auto' ? (Number.isFinite(Number(hourFloat)) ? Number(hourFloat) : 23.0) : MANUAL_TIME_HOURS[mode];
    const h = ((rawH % 24) + 24) % 24;

    let a = CIRCADIAN_STOPS[0];
    let b = CIRCADIAN_STOPS[CIRCADIAN_STOPS.length - 1];
    for (let i = 0; i < CIRCADIAN_STOPS.length - 1; i++) {
      if (h >= CIRCADIAN_STOPS[i].h && h <= CIRCADIAN_STOPS[i + 1].h) {
        a = CIRCADIAN_STOPS[i];
        b = CIRCADIAN_STOPS[i + 1];
        break;
      }
    }
    const span = Math.max(0.001, b.h - a.h);
    const tLin = Math.max(0, Math.min(1, (h - a.h) / span));
    const u = tLin * tLin * (3 - 2 * tLin);
    const lerp = (x, y) => x + (y - x) * u;
    const lerp3 = (v1, v2) => [
      Math.max(0.35, Math.min(1.12, lerp(v1[0], v2[0]))),
      Math.max(0.35, Math.min(1.12, lerp(v1[1], v2[1]))),
      Math.max(0.35, Math.min(1.12, lerp(v1[2], v2[2])))
    ];
    const lerpRgbStr = (c1, c2) => `${Math.round(lerp(c1[0], c2[0]))}, ${Math.round(lerp(c1[1], c2[1]))}, ${Math.round(lerp(c1[2], c2[2]))}`;

    let phase = 'night';
    if (mode !== 'auto') phase = mode;
    else if (h >= 5.0 && h < 8.0) phase = 'dawn';
    else if (h >= 8.0 && h < 16.5) phase = 'day';
    else if (h >= 16.5 && h < 19.5) phase = 'dusk';
    else phase = 'night';

    const labelMap = { dawn: 'Bình minh', day: 'Ban ngày', dusk: 'Hoàng hôn', night: 'Đêm khuya' };
    return {
      phase,
      label: labelMap[phase] || 'Đêm khuya',
      hour: h,
      nightFactor: Math.max(0, Math.min(1, lerp(a.nightFactor, b.nightFactor))),
      starVisibility: Math.max(0, Math.min(1, lerp(a.starVis, b.starVis))),
      skyTint: lerp3(a.sky, b.sky),
      rayTint: lerp3(a.ray, b.ray),
      shadowTint: lerp3(a.shadow, b.shadow),
      hiTint: lerp3(a.hi, b.hi),
      windowGlowRgb: lerpRgbStr(a.winRgb, b.winRgb),
      dustRgb: lerpRgbStr(a.dustRgb, b.dustRgb)
    };
  }

  function createWindowWeatherState(rng = Math.random) {
    const particles = Array.from({ length: 54 }, (_, i) => {
      const z = 0.25 + (i / 54) * 0.75;
      return { x: rng(), y: rng(), z, ph: rng() * Math.PI * 2, speed: 0.72 + rng() * 0.56 };
    });
    const glassDrops = Array.from({ length: 18 }, () => ({
      x: 0.14 + rng() * 0.82,
      y: rng(),
      r: rng(),
      vy: 0.014 + rng() * 0.032,
      alpha: 0.45 + rng() * 0.50,
      stall: rng() * 1.8
    }));
    return {
      particles,
      glassDrops,
      meteor: { active: false, x: 0.85, y: 0.10, dx: -0.45, dy: 0.28, p: 0, dur: 0.85, wait: 3.2 },
      lightningFlash: 0,
      lightningCd: 4.0,
      windTilt: -0.14
    };
  }

  function stepWindowWeather(ws, dt, opts = {}) {
    const d = Math.min(0.05, Math.max(0.001, dt || 0.016));
    const mode = opts.weatherMode || 'clear';
    const intensity = Math.max(0, Math.min(1.5, opts.intensity ?? 1.0));
    const breezeX = Math.max(-1, Math.min(1, opts.breezeX || 0));
    const bassEnv = Math.max(0, Math.min(1.5, opts.bassEnv || 0));
    const kickHit = Math.max(0, Math.min(1.5, opts.kickHit || 0));
    const starVis = Math.max(0, Math.min(1, opts.starVisibility || 0));
    const reducedMotion = Boolean(opts.reducedMotion);
    const motionScale = reducedMotion ? 0.32 : 1.0;

    ws.windTilt += ((-0.14 + breezeX * 0.16) - ws.windTilt) * (1 - Math.exp(-d * 4.5));

    if (mode === 'rain') {
      const speedMult = (0.75 + intensity * 0.35) * motionScale;
      for (const p of ws.particles) {
        p.y += (1.15 + p.z * 1.45) * p.speed * speedMult * d;
        p.x += ws.windTilt * (0.65 + p.z * 0.75) * speedMult * d;
        if (p.y > 1.08) { p.y = -0.08; p.x = (p.x + 0.37) % 1.0; }
        if (p.x < -0.08) p.x += 1.12;
        if (p.x > 1.08) p.x -= 1.12;
      }
      for (const gd of ws.glassDrops) {
        gd.stall -= d;
        if (gd.stall <= 0) {
          gd.y += gd.vy * (0.65 + intensity * 0.55) * motionScale * d;
          if (gd.y > 1.05) {
            gd.y = -0.04;
            gd.x = 0.14 + ((gd.x * 1.73 + 0.29) % 0.82);
            gd.stall = 0.4 + ((gd.r * 2.1) % 1.4);
          }
        }
      }
      ws.lightningCd = Math.max(0, ws.lightningCd - d);
      if (!reducedMotion && intensity >= 0.45 && ws.lightningCd <= 0 && (kickHit > 0.58 || bassEnv > 0.72)) {
        ws.lightningFlash = Math.min(0.28, 0.14 + Math.min(0.14, kickHit * 0.14) * Math.min(1.1, intensity));
        ws.lightningCd = 5.5 + (ws.particles[0].ph % 4.5);
      } else {
        ws.lightningFlash *= Math.exp(-d * 7.5);
        if (ws.lightningFlash < 0.002) ws.lightningFlash = 0;
      }
    } else if (mode === 'snow') {
      ws.lightningFlash = 0;
      const speedMult = (0.65 + intensity * 0.35) * motionScale;
      for (const p of ws.particles) {
        p.y += (0.09 + p.z * 0.16) * p.speed * speedMult * d;
        p.x += (ws.windTilt * 0.14 + breezeX * 0.05) * (0.6 + p.z * 0.6) * speedMult * d;
        if (p.y > 1.06) { p.y = -0.06; p.x = (p.x + 0.41) % 1.0; }
        if (p.x < -0.06) p.x += 1.10;
        if (p.x > 1.06) p.x -= 1.10;
      }
    } else if (mode === 'sakura') {
      ws.lightningFlash = 0;
      const speedMult = (0.72 + intensity * 0.32) * motionScale;
      for (const p of ws.particles) {
        p.y += (0.11 + p.z * 0.15) * p.speed * speedMult * d;
        p.x += (-0.11 + breezeX * 0.10) * (0.65 + p.z * 0.55) * speedMult * d;
        if (p.y > 1.06 || p.x < -0.08) {
          p.y = -0.06 + ((p.ph * 0.09) % 0.25);
          p.x = 0.25 + ((p.x + 0.63 + p.ph * 0.17) % 0.85);
        }
      }
    } else {
      ws.lightningFlash = 0;
      // Clear sky: periodic shooting stars during starry dusk/night
      const m = ws.meteor;
      if (m.active) {
        m.p += (d / Math.max(0.35, m.dur)) * (reducedMotion ? 0.45 : 1.0);
        if (m.p >= 1) {
          m.active = false;
          m.wait = 4.2 + ((ws.particles[3].ph * 1.7) % 5.0);
        }
      } else if (starVis > 0.30 && intensity > 0.15 && !reducedMotion) {
        m.wait -= d;
        if (m.wait <= 0) {
          m.active = true;
          m.p = 0;
          const seed = (m.x * 7.13 + m.y * 13.7 + d * 100) % 1;
          m.x = 0.62 + seed * 0.34;
          m.y = 0.04 + ((seed * 3.1) % 0.26);
          m.dx = -0.34 - ((seed * 1.9) % 0.20);
          m.dy = 0.20 + ((seed * 2.3) % 0.14);
          m.dur = 0.65 + ((seed * 1.3) % 0.35);
        }
      }
    }

    const weatherDim = mode === 'rain'
      ? Math.min(0.42, 0.22 * intensity)
      : (mode === 'snow' ? Math.min(0.24, 0.12 * intensity) : 0);

    return {
      weatherDim,
      lightningFlash: Math.max(0, Math.min(0.22, ws.lightningFlash)),
      weatherLabel: WEATHER_LABELS[mode] || 'Quang đãng'
    };
  }

  function formatAmbientClockLabel(dateObj, atmos, weatherMode = 'clear') {
    const dt = dateObj instanceof Date ? dateObj : new Date();
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    const phaseLabel = (atmos && atmos.label) ? atmos.label : 'Đêm khuya';
    const wLabel = WEATHER_LABELS[weatherMode] || 'Quang đãng';
    return {
      timeText: `${hh}:${mm}`,
      metaText: `${phaseLabel} · ${wLabel}`
    };
  }

  // Real-Time BPM Tempo Tracker & Beat-Grid Phase Lock + Stereo 3-Character Groove + Depth-Separated Lyric Router
  function createBpmTrackerState() {
    return {
      bpm: 124,
      targetBpm: 124,
      confidence: 0,
      beatPhase: 0,
      barBeat: 0,
      beatPulse: 0,
      halfBeatPulse: 0,
      clockSec: 0,
      lastOnsetSec: -10,
      onsets: [],
      prevKick: 0,
      prevSnare: 0,
      silenceSec: 0
    };
  }

  function stepBpmTracker(state, audioSnap, dt, opts = {}) {
    const d = Math.min(0.05, Math.max(0.001, Number(dt) || 0.016));
    const enabled = opts.enabled !== false;
    const reducedMotion = Boolean(opts.reducedMotion);
    state.clockSec += d;

    const kick = Math.max(0, Number(audioSnap && audioSnap.kickHit) || 0);
    const snare = Math.max(0, Number(audioSnap && audioSnap.snareHit) || 0);
    const energy = Math.max(0, Number(audioSnap && audioSnap.energy) || 0);
    const playing = Boolean(audioSnap && audioSnap.playing) || energy > 0.035 || kick > 0.10 || snare > 0.12;

    if (!enabled || !playing) {
      state.silenceSec += d;
      state.confidence *= Math.exp(-d * (enabled ? 0.9 : 4.0));
      if (state.confidence < 0.01) state.confidence = 0;
      state.beatPulse *= Math.exp(-d * 9.0);
      state.halfBeatPulse *= Math.exp(-d * 9.0);
      state.prevKick = kick;
      state.prevSnare = snare;
      return {
        bpm: state.bpm,
        confidence: state.confidence,
        beatPhase: state.beatPhase,
        barBeat: state.barBeat,
        beatPulse: state.beatPulse,
        halfBeatPulse: state.halfBeatPulse
      };
    }

    state.silenceSec = 0;
    const kickRise = kick > 0.26 && kick > state.prevKick + 0.03;
    const snareRise = snare > 0.34 && snare > state.prevSnare + 0.05;
    const isOnset = (kickRise || snareRise) && (state.clockSec - state.lastOnsetSec >= 0.24);

    if (isOnset) {
      state.lastOnsetSec = state.clockSec;
      state.onsets.push(state.clockSec);
      const cutoff = state.clockSec - 12.0;
      while (state.onsets.length > 48 || (state.onsets.length > 0 && state.onsets[0] < cutoff)) {
        state.onsets.shift();
      }

      if (state.onsets.length >= 3) {
        const minBpm = 70;
        const maxBpm = 185;
        const bins = new Float32Array(maxBpm - minBpm + 1);
        let pairCount = 0;
        const n = state.onsets.length;
        for (let i = 1; i < n; i++) {
          const maxLag = Math.min(4, i);
          for (let lag = 1; lag <= maxLag; lag++) {
            const ioi = state.onsets[i] - state.onsets[i - lag];
            if (ioi < 0.24 || ioi > 2.55) continue;
            let cand = (60.0 / ioi) * lag;
            while (cand < minBpm) cand *= 2;
            while (cand > maxBpm) cand *= 0.5;
            if (cand < minBpm || cand > maxBpm) continue;
            const recency = 0.55 + 0.45 * (i / n);
            const lagW = lag === 1 ? 0.65 : (lag === 2 ? 0.85 : (lag === 3 ? 0.95 : 1.0));
            const w = recency * lagW;
            const idxCenter = Math.round(cand) - minBpm;
            for (let off = -2; off <= 2; off++) {
              const bi = idxCenter + off;
              if (bi >= 0 && bi < bins.length) {
                const dist = Math.abs((minBpm + bi) - cand);
                const k = Math.max(0, 1.0 - dist / 2.2);
                bins[bi] += w * k;
              }
            }
            pairCount += w;
          }
        }
        let bestIdx = 0;
        let bestScore = 0;
        for (let bi = 0; bi < bins.length; bi++) {
          if (bins[bi] > bestScore) {
            bestScore = bins[bi];
            bestIdx = bi;
          }
        }
        if (bestScore > 0.5 && pairCount > 0) {
          let wSum = 0;
          let bSum = 0;
          for (let off = -2; off <= 2; off++) {
            const bi = bestIdx + off;
            if (bi >= 0 && bi < bins.length) {
              wSum += bins[bi];
              bSum += bins[bi] * (minBpm + bi);
            }
          }
          const estBpm = wSum > 0 ? (bSum / wSum) : (minBpm + bestIdx);
          state.targetBpm = Math.max(minBpm, Math.min(maxBpm, estBpm));
          const consistency = Math.min(1, bestScore / Math.max(1.2, pairCount * 0.42));
          const countFactor = Math.min(1, (state.onsets.length - 2) / 6);
          const targetConf = Math.max(0.15, Math.min(1, consistency * 0.72 + countFactor * 0.35));
          state.confidence += (targetConf - state.confidence) * 0.32;
        }
      }

      // Gently nudge beat-grid phase toward 0 on strong kick downbeats so motion locks cleanly to the groove
      if (kickRise && state.confidence > 0.25) {
        let phaseErr = state.beatPhase;
        if (phaseErr > 0.5) phaseErr -= 1.0;
        state.beatPhase = ((state.beatPhase - phaseErr * 0.26) % 1 + 1) % 1;
      }
    } else if (state.clockSec - state.lastOnsetSec > 2.2) {
      state.confidence *= Math.exp(-d * 0.55);
      if (state.confidence < 0.01) state.confidence = 0;
    }

    state.bpm += (state.targetBpm - state.bpm) * (1 - Math.exp(-d * 3.2));
    const prevPhase = state.beatPhase;
    const beatRate = Math.max(70, Math.min(185, state.bpm)) / 60.0;
    const nextPhase = prevPhase + beatRate * d;
    if (nextPhase >= 1.0) {
      state.barBeat = (state.barBeat + Math.floor(nextPhase)) % 4;
      state.beatPulse = Math.max(state.beatPulse, 0.72 + 0.28 * state.confidence);
    }
    if (prevPhase < 0.5 && (nextPhase % 1.0) >= 0.5) {
      state.halfBeatPulse = Math.max(state.halfBeatPulse, 0.65 + 0.30 * state.confidence);
    }
    state.beatPhase = nextPhase % 1.0;

    const decayRate = 6.5 + (state.bpm - 70) * 0.035;
    state.beatPulse *= Math.exp(-d * decayRate);
    state.halfBeatPulse *= Math.exp(-d * (decayRate * 1.15));
    if (state.beatPulse < 0.002) state.beatPulse = 0;
    if (state.halfBeatPulse < 0.002) state.halfBeatPulse = 0;

    state.prevKick = kick;
    state.prevSnare = snare;

    const rmScale = reducedMotion ? 0.35 : 1.0;
    return {
      bpm: state.bpm,
      confidence: state.confidence,
      beatPhase: state.beatPhase,
      barBeat: state.barBeat,
      beatPulse: state.beatPulse * rmScale,
      halfBeatPulse: state.halfBeatPulse * rmScale
    };
  }

  function computeStereoCharacterGroove(bpmSnap, audioSnap, holdVals = {}, opts = {}) {
    const zero = {
      left:   { headRot: 0, earL: 0, earR: 0, tail: 0, plushBounce: 0 },
      center: { headRot: 0, headNod: 0, earL: 0, earR: 0, haloY: 0, haloRot: 0, haloGlow: 0 },
      right:  { headRot: 0, earL: 0, earR: 0, tail: 0 }
    };
    if (opts.enabled === false || !bpmSnap || !audioSnap) return zero;

    const A = Math.max(0, Math.min(2.2, opts.audioScale ?? 1.0));
    const S = Math.max(0, Math.min(2.0, opts.springScale ?? 1.0));
    const rm = opts.reducedMotion ? 0.30 : 1.0;
    const conf = Math.max(0, Math.min(1, Number(bpmSnap.confidence) || 0));
    const energy = Math.max(0, Math.min(1.5, Number(audioSnap.energy) || 0));
    const grooveGain = Math.min(1.15, (0.28 + conf * 0.72) * Math.min(1.1, energy * 1.45 + (bpmSnap.beatPulse || 0) * 0.45)) * A * S * rm;
    if (grooveGain < 0.005) return zero;

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const pan = clamp(Number(audioSnap.stereoPan) || 0, -1, 1);
    const leftStereo = clamp(0.68 + Math.max(0, -pan) * 0.56 - Math.max(0, pan) * 0.26, 0.32, 1.25);
    const rightStereo = clamp(0.68 + Math.max(0, pan) * 0.56 - Math.max(0, -pan) * 0.26, 0.32, 1.25);
    const centerStereo = clamp(0.76 + (1.0 - Math.abs(pan)) * 0.34, 0.45, 1.15);

    const phase = Number(bpmSnap.beatPhase) || 0;
    const barBeat = ((Number(bpmSnap.barBeat) || 0) % 4 + 4) % 4;
    const beatPulse = clamp(Number(bpmSnap.beatPulse) || 0, 0, 1);
    const halfPulse = clamp(Number(bpmSnap.halfBeatPulse) || 0, 0, 1);
    const barPhase = (barBeat + phase) / 4.0;
    const barSway = Math.sin(barPhase * Math.PI * 2);
    const beatWave = Math.sin(phase * Math.PI * 2);

    const sub = clamp(Number(audioSnap.subEnv) || 0, 0, 1.4);
    const bass = clamp(Number(audioSnap.bassEnv) || 0, 0, 1.4);
    const mid = clamp(Number(audioSnap.midEnv) || 0, 0, 1.4);
    const vocal = clamp(Number(audioSnap.vocalEnv) || 0, 0, 1.4);
    const high = clamp(Number(audioSnap.highEnv) || 0, 0, 1.4);
    const hat = clamp(Number(audioSnap.hatHit) || 0, 0, 1.4);

    const hL = 1.0 - clamp(Number(holdVals.left) || 0, 0, 1) * 0.85;
    const hC = 1.0 - clamp(Number(holdVals.center) || 0, 0, 1) * 0.85;
    const hR = 1.0 - clamp(Number(holdVals.right) || 0, 0, 1) * 0.85;

    // Shiro · Claude (Left): Sub/Bass + Left stereo channel + strong beats 1 & 3
    const strongBeat = (barBeat === 0 || barBeat === 2) ? 1.18 : 0.58;
    const leftDrive = grooveGain * leftStereo * hL * (0.42 + sub * 0.55 + bass * 0.45);
    const leftHead = clamp((barSway * 0.011 + beatPulse * strongBeat * 0.009 * (barBeat === 0 ? -1 : 1)) * leftDrive, -0.022, 0.022);
    const leftEarAmt = clamp((beatPulse * strongBeat * 0.036 + Math.abs(beatWave) * 0.010) * leftDrive, 0, 0.048);
    const leftTail = clamp((Math.sin(barPhase * Math.PI * 4) * 0.034 + beatPulse * strongBeat * 0.020) * leftDrive, -0.055, 0.055);
    const plushBounce = clamp((beatPulse * strongBeat * 0.085 + sub * 0.045) * leftDrive, 0, 0.14);

    // Cinnamley · GPT (Center): Vocal/Mid + Center stereo image + downbeat bar levitation & halo glow
    const downbeatBoost = barBeat === 0 ? 1.25 : 0.65;
    const centerDrive = grooveGain * centerStereo * hC * (0.40 + vocal * 0.58 + mid * 0.34);
    const centerHead = clamp((barSway * 0.009 + Math.cos(barPhase * Math.PI * 2) * 0.004) * centerDrive, -0.018, 0.018);
    const centerNod = clamp((beatPulse * downbeatBoost * 0.0028 + Math.sin(phase * Math.PI) * 0.0012) * centerDrive, -0.0045, 0.0045);
    const centerEar = clamp((beatPulse * downbeatBoost * 0.022 + vocal * 0.012) * centerDrive, 0, 0.038);
    const haloY = clamp((-beatPulse * downbeatBoost * 0.0046 - Math.sin(barPhase * Math.PI * 2) * 0.0022) * centerDrive, -0.008, 0.008);
    const haloRot = clamp((barSway * 0.024 + beatPulse * 0.014) * centerDrive, -0.045, 0.045);
    const haloGlow = clamp((beatPulse * downbeatBoost * 0.16 + vocal * 0.10) * centerDrive, 0, 0.28);

    // Rei · Gemini (Right): High/Hi-hat + Right stereo channel + off-beats 2 & 4 / half-beat agility
    const offBeat = (barBeat === 1 || barBeat === 3) ? 1.22 : 0.56;
    const rightDrive = grooveGain * rightStereo * hR * (0.40 + high * 0.56 + hat * 0.44 + mid * 0.22);
    const rightHead = clamp((-barSway * 0.011 + (beatPulse * offBeat + halfPulse * 0.72) * 0.008 * (barBeat === 1 ? 1 : -1)) * rightDrive, -0.022, 0.022);
    const rightEarAmt = clamp((beatPulse * offBeat * 0.026 + halfPulse * 0.022 + hat * 0.016) * rightDrive, 0, 0.048);
    const rightTail = clamp((-Math.sin(barPhase * Math.PI * 4 + 0.9) * 0.032 + (beatPulse * offBeat + halfPulse * 0.65) * 0.022) * rightDrive, -0.055, 0.055);

    return {
      left:   { headRot: leftHead, earL: leftEarAmt, earR: -leftEarAmt * 0.88, tail: leftTail, plushBounce },
      center: { headRot: centerHead, headNod: centerNod, earL: centerEar, earR: -centerEar * 0.92, haloY, haloRot, haloGlow },
      right:  { headRot: rightHead, earL: -rightEarAmt * 0.84, earR: rightEarAmt, tail: rightTail }
    };
  }

  function resolveLyricDepthSeparation(chunk, mainSlot, splitEnabled = true, lyricBehind = true) {
    const safeMainSlot = [0, 1, 2, 3].includes(mainSlot) ? mainSlot : 3;
    if (!splitEnabled || !chunk) {
      return {
        isWhisper: false,
        mainSlot: safeMainSlot,
        whisperSide: 'left',
        cameraDamp: 1.0,
        secondary: null
      };
    }

    const idx = chunk.adlibOnly ? (chunk.voiceIndex??chunk.idx??0) : (chunk.idx??0);
    const isWhisper = Boolean(chunk.adlibOnly);
    if (isWhisper) {
      const whisperSlot = lyricBehind ? (idx % 2 === 0 ? 1 : 2) : 3;
      return {
        isWhisper: true,
        mainSlot: whisperSlot,
        whisperSide: idx % 2 === 0 ? 'left' : 'right',
        cameraDamp: 0.40,
        secondary: null
      };
    }

    const adlibTxt = typeof chunk.adlib === 'string' ? chunk.adlib.trim() : '';
    const transTxt = typeof chunk.trans === 'string' ? chunk.trans.trim() : '';
    const romaTxt  = typeof chunk.roma  === 'string' ? chunk.roma.trim()  : '';
    let secondary = null;
    const secText = adlibTxt || transTxt || romaTxt;
    if (secText) {
      const role = adlibTxt ? 'adlib' : (transTxt ? 'trans' : 'roma');
      let subSlot = 2;
      if (!lyricBehind) {
        subSlot = 3;
      } else if (safeMainSlot === 0) {
        subSlot = 2;
      } else if (safeMainSlot === 1) {
        subSlot = 2;
      } else if (safeMainSlot === 2) {
        subSlot = 1;
      } else {
        subSlot = 2;
      }
      const mainY = (chunk.layout && Number.isFinite(chunk.layout.y)) ? chunk.layout.y : 0.50;
      const yPos = safeMainSlot === 0 ? 0.78 : (mainY > 0.50 ? 0.20 : 0.78);
      const xPos = role === 'adlib' ? (idx % 2 === 0 ? 0.28 : 0.72) : 0.50;
      const align = role === 'adlib' ? (idx % 2 === 0 ? 'left' : 'right') : 'center';
      secondary = {
        text: secText,
        role,
        slot: subSlot,
        x: xPos,
        y: yPos,
        align
      };
    }

    return {
      isWhisper: false,
      mainSlot: safeMainSlot,
      whisperSide: 'left',
      cameraDamp: 1.0,
      secondary
    };
  }

  // True Dual-Channel Stereo Pan Extractor (blends real L/R channels when distinct, falls back smoothly on mono sources)
  function computeRealStereoPan(leftLvl, rightLvl, fallbackL = 0, fallbackR = 0) {
    const l = Math.max(0, Math.min(1.5, Number(leftLvl) || 0));
    const r = Math.max(0, Math.min(1.5, Number(rightLvl) || 0));
    const sum = l + r;
    if (sum < 0.008) {
      const fl = Math.max(0, Math.min(1.5, Number(fallbackL) || 0));
      const fr = Math.max(0, Math.min(1.5, Number(fallbackR) || 0));
      const fSum = fl + fr;
      return {
        stereoL: fl,
        stereoR: fr,
        pan: fSum > 0.01 ? Math.max(-1, Math.min(1, (fr - fl) / fSum)) : 0,
        isTrueStereo: false
      };
    }
    const diffRatio = Math.abs(l - r) / sum;
    // If source is practically mono (<2% L/R difference), softly blend in frequency-derived stereo nuance
    if (diffRatio < 0.02 && (fallbackL > 0 || fallbackR > 0)) {
      const bl = l * 0.72 + Math.max(0, Number(fallbackL) || 0) * 0.28;
      const br = r * 0.72 + Math.max(0, Number(fallbackR) || 0) * 0.28;
      const bSum = bl + br;
      return {
        stereoL: bl,
        stereoR: br,
        pan: bSum > 0.01 ? Math.max(-1, Math.min(1, (br - bl) / bSum)) : 0,
        isTrueStereo: false
      };
    }
    return {
      stereoL: l,
      stereoR: r,
      pan: Math.max(-1, Math.min(1, (r - l) / sum)),
      isTrueStereo: true
    };
  }

  // Anti-blowout Filmic Highlight Bloom & Halation budget
  function computeFilmicBloomParams(glow = 1.0, grade = 0.8, nightFactor = 0.5, dropIntensity = 0, focusProgress = 0) {
    const g = Math.max(0, Math.min(2.0, Number(glow) || 0));
    const gr = Math.max(0, Math.min(2.0, Number(grade) || 0));
    const nf = Math.max(0, Math.min(1.0, Number(nightFactor) || 0));
    const dr = Math.max(0, Math.min(1.2, Number(dropIntensity) || 0));
    const fp = Math.max(0, Math.min(1.0, Number(focusProgress) || 0));
    if (g <= 0.01 || gr <= 0.01) return { bloomAmt: 0 };
    const raw = (0.14 + nf * 0.10 + dr * 0.11) * Math.min(1.4, g) * Math.min(1.25, gr) * (1.0 - fp * 0.25);
    return { bloomAmt: Math.max(0, Math.min(0.46, raw)) };
  }

  // Living 3-Character Kemono Social Chemistry, Affection Warmth & Window Pulse
  function createSocialBondState() {
    return {
      affection: { left: 0, center: 0, right: 0 },
      glanceBias: { left: 0, center: 0, right: 0 },
      lastPetChar: null,
      socialCd: 0,
      windowPulse: 0
    };
  }

  function stepCharacterSocialBond(bond, dt, ctx = {}) {
    const d = Math.max(0.001, Math.min(0.1, Number(dt) || 0.016));
    const holdChar = ctx.holdChar || null;
    const petActive = Boolean(ctx.petActive);
    const vocalEnv = Math.max(0, Math.min(1.5, Number(ctx.vocalEnv) || 0));
    const reducedMotion = Boolean(ctx.reducedMotion);
    const chars = ['left', 'center', 'right'];

    if (bond.windowPulse > 0.001) {
      bond.windowPulse = Math.max(0, bond.windowPulse - d * 1.15);
    }
    bond.socialCd = Math.max(0, bond.socialCd - d);

    // Per-character affection warmth builds gently during petting/holding & decays calmly (~24s half-life)
    for (const ch of chars) {
      if (holdChar === ch) {
        const gain = petActive ? 0.42 : 0.16;
        bond.affection[ch] = Math.min(1.0, bond.affection[ch] + gain * d);
        bond.lastPetChar = ch;
      } else {
        bond.affection[ch] = Math.max(0, bond.affection[ch] - d * 0.040);
      }
    }

    // Companion social glance targets: friends gently look toward a petted companion or toward Cinnamley on vocal swells
    const targetGlance = { left: 0, center: 0, right: 0 };
    let sympatheticEar = null;
    if (!reducedMotion) {
      if (holdChar === 'left') {
        targetGlance.center = -0.00075;
        targetGlance.right  = -0.00055;
      } else if (holdChar === 'center') {
        targetGlance.left  =  0.00080;
        targetGlance.right = -0.00080;
      } else if (holdChar === 'right') {
        targetGlance.center =  0.00075;
        targetGlance.left   =  0.00055;
      } else if (vocalEnv > 0.48) {
        const vAmt = Math.min(1.0, (vocalEnv - 0.48) * 1.6);
        targetGlance.left  =  0.00055 * vAmt;
        targetGlance.right = -0.00055 * vAmt;
      }
      if (holdChar && petActive && bond.socialCd <= 0) {
        bond.socialCd = 2.6;
        sympatheticEar = holdChar === 'center' ? 'both' : 'center';
      }
    }

    const lerp = 1 - Math.exp(-d * 4.2);
    for (const ch of chars) {
      bond.glanceBias[ch] += (targetGlance[ch] - bond.glanceBias[ch]) * lerp;
    }

    return {
      glanceX: { left: bond.glanceBias.left, center: bond.glanceBias.center, right: bond.glanceBias.right },
      affectionMax: Math.max(bond.affection.left, bond.affection.center, bond.affection.right),
      sympatheticEar
    };
  }

  // Dedicated upper-right window glass hit zone (called only after foreground props & characters return null)
  function resolveWindowPropTap(u, v) {
    if (!Number.isFinite(u) || !Number.isFinite(v)) return null;
    if (u >= 0.60 && u <= 0.98 && v >= 0.04 && v <= 0.48) return 'window';
    return null;
  }

  // Safe enum cycler for keyboard shortcuts (W -> weather, T -> timeMode)
  function cycleEnumOption(list, current) {
    if (!Array.isArray(list) || list.length === 0) return current;
    const idx = list.indexOf(current);
    return list[(idx + 1) % list.length];
  }

  // Per-word editorial kinetic typography curve (liquid karaoke fill, upcoming ghost preview, outline echo & staggered exit)
  function computeWordKineticState(adjT, wordStart, wordEnd, chunkExitP = 1.0, opts = {}) {
    const t = Number(adjT) || 0;
    const ws = Number(wordStart) || 0;
    const we = Math.max(ws + 0.06, Number(wordEnd) || (ws + 0.24));
    const exitP = Math.max(0, Math.min(1, Number(chunkExitP ?? 1.0)));
    const isWhisper = Boolean(opts.isWhisper);
    const isBgImpact = Boolean(opts.isBgImpact);
    const wordIdx = Math.max(0, Math.floor(Number(opts.wordIdx) || 0));
    const wordCount = Math.max(1, Math.floor(Number(opts.wordCount) || 1));
    const reducedMotion = Boolean(opts.reducedMotion);

    // Staggered per-word exit fade & soft vertical lift so phrases disperse sequentially
    const exitSlot = wordCount > 1 ? (wordIdx / (wordCount - 1)) : 0;
    const staggerExitP = Math.max(0, Math.min(1, (exitP - exitSlot * 0.22) / Math.max(0.25, 1.0 - exitSlot * 0.22)));
    const exitAlpha = staggerExitP * staggerExitP * (3 - 2 * staggerExitP);
    const exitDriftY = reducedMotion ? 0 : -(1 - staggerExitP) * (isWhisper ? 9 : 14);

    if (t < ws - 0.02) {
      const leadDist = Math.max(0, ws - t);
      const previewAlpha = (!isWhisper && !isBgImpact)
        ? Math.max(0.14, Math.min(0.28, 0.24 - leadDist * 0.04))
        : 0;
      return {
        phase: 'upcoming',
        fillP: 0,
        glowDecay: 0,
        previewAlpha,
        risePx: 0,
        overshoot: 1.0,
        echoPx: 0,
        echoAlpha: 0,
        exitAlpha,
        exitDriftY
      };
    }

    const age = Math.max(0, t - ws);
    const dur = Math.max(0.08, we - ws);
    const fillP = Math.max(0, Math.min(1, age / dur));
    const inDur = isWhisper ? 0.24 : 0.14;
    const inP = Math.min(1, age / inDur);
    const easeOut = 1 - Math.pow(1 - inP, 3);
    const overshoot = (isWhisper || reducedMotion) ? 1.0 : (1.0 + Math.sin(inP * Math.PI) * 0.068 * (1 - inP * 0.45));
    const risePx = reducedMotion ? 0 : (1 - easeOut) * (isWhisper ? 10 : 18);

    const echoDur = 0.18;
    const echoP = Math.max(0, 1 - age / echoDur);
    const echoPx = (isWhisper || reducedMotion) ? 0 : echoP * echoP * (isBgImpact ? 18 : 13);
    const echoAlpha = (isWhisper || reducedMotion) ? 0 : echoP * 0.30;

    if (t < we) {
      return {
        phase: 'active',
        fillP,
        glowDecay: 1.0,
        previewAlpha: 0,
        risePx,
        overshoot,
        echoPx,
        echoAlpha,
        exitAlpha,
        exitDriftY
      };
    }

    const postAge = Math.max(0, t - we);
    const glowDecay = Math.exp(-postAge * 4.5);
    return {
      phase: 'past',
      fillP: 1.0,
      glowDecay,
      previewAlpha: 0,
      risePx,
      overshoot,
      echoPx,
      echoAlpha,
      exitAlpha,
      exitDriftY
    };
  }

  // Circadian-harmonized ink palette so lyrics sit naturally inside room lighting (zero generic neon cyan/magenta clashes)
  function resolveLyricPalette(timePhase = 'night', isNight = true, fxType = 'normal') {
    if (fxType === 'censor') {
      return {
        top: '#ffe4e6', mid: '#f472b6', bot: '#c084fc',
        restTop: 'rgba(255, 228, 230, 0.90)', restBot: 'rgba(244, 114, 182, 0.84)',
        stroke: 'rgba(24, 10, 34, 0.78)', whisperStroke: 'rgba(24, 10, 34, 0.50)',
        whisperMid: 'rgba(251, 207, 232, 0.84)', whisperBot: 'rgba(216, 180, 254, 0.74)',
        echoStroke: 'rgba(244, 114, 182, 0.85)', sheen: 'rgba(255, 228, 240, 0.32)'
      };
    }
    if (fxType === 'occult') {
      return {
        top: '#ffffff', mid: '#e9d5ff', bot: '#93c5fd',
        restTop: 'rgba(243, 232, 255, 0.92)', restBot: 'rgba(147, 197, 253, 0.86)',
        stroke: 'rgba(14, 12, 36, 0.78)', whisperStroke: 'rgba(14, 12, 36, 0.50)',
        whisperMid: 'rgba(221, 214, 254, 0.86)', whisperBot: 'rgba(186, 230, 253, 0.76)',
        echoStroke: 'rgba(216, 180, 254, 0.85)', sheen: 'rgba(233, 213, 255, 0.34)'
      };
    }
    if (fxType === 'glitch') {
      return {
        top: '#f0f9ff', mid: '#c4b5fd', bot: '#7dd3fc',
        restTop: 'rgba(224, 242, 254, 0.92)', restBot: 'rgba(196, 181, 253, 0.86)',
        stroke: 'rgba(10, 14, 34, 0.78)', whisperStroke: 'rgba(10, 14, 34, 0.50)',
        whisperMid: 'rgba(203, 213, 255, 0.86)', whisperBot: 'rgba(186, 230, 253, 0.76)',
        echoStroke: 'rgba(125, 211, 252, 0.82)', sheen: 'rgba(224, 242, 254, 0.32)'
      };
    }
    if (fxType === 'impact') {
      return {
        top: '#ffffff', mid: isNight ? '#e0f2fe' : '#fde7f3', bot: isNight ? '#93c5fd' : '#f0abfc',
        restTop: 'rgba(255, 255, 255, 0.94)', restBot: isNight ? 'rgba(147, 197, 253, 0.86)' : 'rgba(240, 171, 252, 0.86)',
        stroke: 'rgba(10, 12, 32, 0.80)', whisperStroke: 'rgba(10, 12, 32, 0.52)',
        whisperMid: 'rgba(226, 232, 240, 0.88)', whisperBot: 'rgba(196, 181, 253, 0.78)',
        echoStroke: 'rgba(255, 255, 255, 0.85)', sheen: 'rgba(255, 255, 255, 0.36)'
      };
    }
    const ph = String(timePhase || (isNight ? 'night' : 'day'));
    if (ph === 'dawn') {
      return {
        top: '#fff7ed', mid: '#fed7aa', bot: '#f9a8d4',
        restTop: 'rgba(255, 247, 237, 0.92)', restBot: 'rgba(253, 186, 116, 0.84)',
        stroke: 'rgba(38, 18, 34, 0.72)', whisperStroke: 'rgba(38, 18, 34, 0.46)',
        whisperMid: 'rgba(254, 215, 170, 0.86)', whisperBot: 'rgba(251, 207, 232, 0.76)',
        echoStroke: 'rgba(253, 186, 116, 0.78)', sheen: 'rgba(255, 247, 237, 0.34)'
      };
    }
    if (ph === 'dusk') {
      return {
        top: '#fff1f2', mid: '#f5d0fe', bot: '#c4b5fd',
        restTop: 'rgba(255, 241, 242, 0.92)', restBot: 'rgba(216, 180, 254, 0.85)',
        stroke: 'rgba(30, 14, 42, 0.74)', whisperStroke: 'rgba(30, 14, 42, 0.48)',
        whisperMid: 'rgba(251, 207, 232, 0.86)', whisperBot: 'rgba(196, 181, 253, 0.76)',
        echoStroke: 'rgba(240, 171, 252, 0.78)', sheen: 'rgba(253, 230, 255, 0.34)'
      };
    }
    if (ph === 'day') {
      return {
        top: '#ffffff', mid: '#ede9fe', bot: '#c4b5fd',
        restTop: 'rgba(250, 245, 255, 0.94)', restBot: 'rgba(196, 181, 253, 0.86)',
        stroke: 'rgba(24, 16, 48, 0.72)', whisperStroke: 'rgba(24, 16, 48, 0.46)',
        whisperMid: 'rgba(237, 233, 254, 0.88)', whisperBot: 'rgba(221, 214, 254, 0.78)',
        echoStroke: 'rgba(221, 214, 254, 0.80)', sheen: 'rgba(255, 255, 255, 0.34)'
      };
    }
    // Midnight / moonlight default
    return {
      top: '#f8fafc', mid: '#e0f2fe', bot: '#a5b4fc',
      restTop: 'rgba(224, 242, 254, 0.92)', restBot: 'rgba(165, 180, 252, 0.84)',
      stroke: 'rgba(8, 12, 34, 0.76)', whisperStroke: 'rgba(8, 12, 34, 0.48)',
      whisperMid: 'rgba(203, 213, 255, 0.86)', whisperBot: 'rgba(186, 230, 253, 0.76)',
      echoStroke: 'rgba(186, 230, 253, 0.80)', sheen: 'rgba(224, 242, 254, 0.32)'
    };
  }

  // Breathy expanding letter-spacing & feather-soft stereo drift for whispered/ad-lib vocal layers
  function computeWhisperTypographyDrift(chunkProg = 0, nowSec = 0, stereoPan = 0, whisperSide = 'left', reducedMotion = false) {
    const p = Math.max(0, Math.min(1, Number(chunkProg) || 0));
    const t = Number(nowSec) || 0;
    const pan = Math.max(-1, Math.min(1, Number(stereoPan) || 0));
    const sign = whisperSide === 'right' ? 1 : -1;
    const letterSpaceFactor = reducedMotion ? 0.05 : (0.04 + p * 0.095);
    const driftX = reducedMotion ? 0 : (sign * (p - 0.5) * 24 + pan * 20 + Math.sin(t * 1.1) * 5.5);
    const driftY = reducedMotion ? 0 : (Math.cos(t * 1.45) * 3.5);
    const tilt = sign * 0.015;
    return { letterSpaceFactor, driftX, driftY, tilt };
  }

