'use strict';
// 4-tier optical DOF, 2.5D rim lighting & depth-interleaved atmosphere

  // =========================================================================
  // 6M. TRUE 4-TIER PER-LAYER OPTICAL DEPTH OF FIELD (50mm f/1.4 FOCUS PULL)
  // =========================================================================
  const DOF_FOCUS_MODES = ['auto', 'bg', 'chars', 'hero', 'fg'];
  const DOF_TIER_PRESETS = {
    bg:    { id: 'bg',    label: 'Nền phòng', z: 0.16, tol: 0.055, apertureBias: 1.08 },
    chars: { id: 'chars', label: 'Nhân vật',  z: 0.86, tol: 0.145, apertureBias: 0.94 },
    hero:  { id: 'hero',  label: 'Cinnamley', z: 1.00, tol: 0.036, apertureBias: 1.18 },
    fg:    { id: 'fg',    label: 'Tiền cảnh', z: 1.14, tol: 0.068, apertureBias: 1.22 }
  };

  function getLayerOpticalDepth(layerId) {
    if (!layerId || typeof layerId !== 'string') return 0.86;
    if (layerId === 'bg_room' || layerId === 'window_weather') return 0.12;
    if (layerId === 'bg_vines') return 0.34;
    if (layerId.startsWith('left_')) return 0.72;
    if (layerId.startsWith('right_')) return 0.78;
    if (layerId === 'center_halo') return 0.98;
    if (layerId.startsWith('center_')) return 1.00;
    if (layerId === 'fg_duvet') return 1.08;
    if (layerId === 'fg_headphones' || layerId === 'fg_laptop') return 1.15;
    if (layerId.startsWith('solo_')) {
      if (layerId.endsWith('_bg') || layerId.endsWith('_signature') || layerId === 'solo_shiro_window_cat') return 0.15;
      if (layerId === 'solo_shiro_fg_leaves' || layerId === 'solo_shiro_lantern' || layerId === 'solo_rei_chime') return 0.38;
      if (layerId.startsWith('solo_cin_wing') || layerId === 'solo_rei_backhair') return 0.82;
      if (layerId === 'solo_cin_plush' || layerId === 'solo_shiro_plush') return 0.90;
      if (layerId === 'solo_rei_fg_blossoms') return 1.12;
      return 0.86;
    }
    return 0.86;
  }

  function createOpticalDofState() {
    return {
      focalZ: 0.86,
      targetZ: 0.86,
      tol: 0.145,
      targetTol: 0.145,
      apertureMult: 1.0,
      targetApertureMult: 1.0,
      activeTier: 'chars',
      label: 'Nhân vật',
      mode: 'auto',
      rackPulse: 0
    };
  }

  function resolveOpticalFocusTarget(mode, ctx = {}) {
    const safeMode = DOF_FOCUS_MODES.includes(mode) ? mode : 'auto';
    if (safeMode !== 'auto') {
      const p = DOF_TIER_PRESETS[safeMode];
      return { z: p.z, tol: p.tol, tier: p.id, label: p.label, apertureMult: p.apertureBias };
    }

    // Solo character scenes place the entire portrait rig around z = 0.86 (0.82..0.90),
    // keeping character anatomy razor-sharp while softly bokeh-blurring BG (0.15), window props (0.38) & FG blossoms (1.12).
    if (ctx.soloChar) {
      const lblMap = { left: 'Shiro', right: 'Rei', center: 'Cinnamley' };
      const holdProgSolo = Math.max(0, Math.min(1, Number(ctx.holdProgress) || 0));
      return {
        z: 0.86,
        tol: holdProgSolo > 0.06 ? 0.065 : 0.095,
        tier: 'chars',
        label: lblMap[ctx.soloChar] || 'Nhân vật',
        apertureMult: holdProgSolo > 0.06 ? (1.06 + holdProgSolo * 0.36) : 0.96
      };
    }

    // Priority 1: Active character hold / hub focus pulls shallow f/1.4 portrait onto that character's plane
    const holdChar = ctx.holdChar || null;
    const holdProg = Math.max(0, Math.min(1, Number(ctx.holdProgress) || 0));
    if (holdChar && holdProg > 0.06) {
      const zMap = { left: 0.72, right: 0.78, center: 1.00 };
      const lblMap = { left: 'Shiro', right: 'Rei', center: 'Cinnamley' };
      return {
        z: zMap[holdChar] ?? 0.86,
        tol: 0.036,
        tier: holdChar === 'center' ? 'hero' : 'chars',
        label: lblMap[holdChar] || 'Nhân vật',
        apertureMult: 1.04 + holdProg * 0.42
      };
    }

    // Priority 2: Active Cinema Director close-up shot pulls optical focus to that subject plane
    const shot = ctx.cinemaShot || 'wide';
    const cineDof = Math.max(0, Math.min(1, Number(ctx.cinemaDof) || 0));
    if (shot === 'portrait_left') {
      return { z: 0.72, tol: 0.040, tier: 'chars', label: 'Shiro', apertureMult: 1.05 + cineDof * 0.48 };
    }
    if (shot === 'portrait_right') {
      return { z: 0.78, tol: 0.040, tier: 'chars', label: 'Rei', apertureMult: 1.05 + cineDof * 0.48 };
    }
    if (shot === 'hero_center') {
      return { z: 1.00, tol: 0.036, tier: 'hero', label: 'Cinnamley', apertureMult: 1.08 + cineDof * 0.50 };
    }
    if (shot === 'dutch_drift') {
      return { z: 0.94, tol: 0.078, tier: 'hero', label: 'Góc nghiêng', apertureMult: 1.02 + cineDof * 0.35 };
    }

    // Priority 3: Gentle interactive cursor focus pull when hovering props, characters, or window
    if (ctx.pointerFresh) {
      if (ctx.hoverProp === 'headphones' || ctx.hoverProp === 'laptop') {
        return { z: 1.14, tol: 0.068, tier: 'fg', label: 'Tiền cảnh', apertureMult: 1.14 };
      }
      if (ctx.hoverChar === 'left') {
        return { z: 0.72, tol: 0.055, tier: 'chars', label: 'Shiro', apertureMult: 1.04 };
      }
      if (ctx.hoverChar === 'right') {
        return { z: 0.78, tol: 0.055, tier: 'chars', label: 'Rei', apertureMult: 1.04 };
      }
      if (ctx.hoverChar === 'center') {
        return { z: 1.00, tol: 0.050, tier: 'hero', label: 'Cinnamley', apertureMult: 1.06 };
      }
      if (ctx.hoverWindow) {
        return { z: 0.16, tol: 0.055, tier: 'bg', label: 'Nền phòng', apertureMult: 1.04 };
      }
    }

    // Default idle/wide: balanced 3-character focal plane (all 3 chars crisp, BG room + near FG duvet/props softly bokeh'd)
    return { z: 0.86, tol: 0.145, tier: 'chars', label: 'Nhân vật', apertureMult: 0.94 };
  }

  function computeLayerOpticalDof(layerDepth, focalZ, strength, opts = {}) {
    const enabled = opts.enabled !== false;
    const rawStr = enabled ? Math.max(0, Math.min(2.4, Number(strength) || 0)) : 0;
    if (rawStr <= 0.005) {
      return { coc: 0, screenRadius: 0, bokehBoost: 0, shadowBlurAdd: 0 };
    }
    const tol = Math.max(0.01, Number(opts.tol ?? 0.045));
    const dz = (Number(layerDepth) || 0.86) - (Number(focalZ) || 0.86);
    const absDz = Math.abs(dz);
    if (absDz <= tol) {
      return { coc: 0, screenRadius: 0, bokehBoost: 0, shadowBlurAdd: 0 };
    }
    // Thin-lens asymmetric Circle of Confusion: near-field layers (closer than focal plane) blur stronger like f/1.4 glass
    const isNear = dz > 0;
    const nearMult = isNear ? 1.62 : 1.0;
    const excess = (absDz - tol) * nearMult;
    const rawCoc = Math.min(1.0, Math.pow(excess * 1.18, 0.92));
    const coc = Math.max(0, Math.min(1.0, rawCoc * Math.min(1.45, 0.55 + rawStr * 0.62)));
    // Screen-height fraction radius capped safely so bokeh looks creamy without tearing silhouettes
    const maxRad = opts.isSoftwareGl ? 0.0135 : 0.0175;
    const screenRadius = Math.min(maxRad, coc * (0.0055 + rawStr * 0.0072));
    const bokehBoost = coc * Math.min(1.4, 0.38 + rawStr * 0.56);
    const shadowBlurAdd = coc * 0.010 * Math.min(1.5, rawStr);
    return { coc, screenRadius, bokehBoost, shadowBlurAdd };
  }

  function computeLayerDofUvRadius(screenRadius, box, scale = 1.1, aspect = 16 / 9) {
    const sr = Math.max(0, Number(screenRadius) || 0);
    if (sr <= 0.0001 || !Array.isArray(box) || box.length < 4) return [0, 0];
    const bw = Math.max(0.06, (box[2] - box[0]) * aspect);
    const bh = Math.max(0.06, box[3] - box[1]);
    const sc = Math.max(0.5, Number(scale) || 1.0);
    // Aspect-corrected isotropic circular bokeh disc in local layer texture UV space, safely clamped for tiny layers
    const radU = Math.min(0.11, sr / (bw * sc));
    const radV = Math.min(0.11, sr / (bh * sc));
    return [radU, radV];
  }

  function stepOpticalDofState(st, dt, ctx = {}) {
    const d = Math.max(0.001, Math.min(0.1, Number(dt) || 0.016));
    const enabled = Boolean(ctx.filtersMaster !== false) && Math.max(0, Number(ctx.fxDof) || 0) > 0.005;
    const mode = DOF_FOCUS_MODES.includes(ctx.mode) ? ctx.mode : 'auto';
    const tgt = resolveOpticalFocusTarget(mode, ctx);
    const reducedMotion = Boolean(ctx.reducedMotion);

    const prevTarget = st.targetZ ?? 0.86;
    if (Math.abs(tgt.z - prevTarget) > 0.08) {
      st.rackPulse = Math.max(st.rackPulse || 0, Math.min(1.0, Math.abs(tgt.z - prevTarget) * 1.15));
    }
    st.targetZ = tgt.z;
    st.targetTol = tgt.tol;
    st.targetApertureMult = tgt.apertureMult;
    st.activeTier = tgt.tier;
    st.label = tgt.label;
    st.mode = mode;

    const pullRate = reducedMotion ? 11.0 : 5.4;
    const k = 1 - Math.exp(-d * pullRate);
    st.focalZ += (st.targetZ - (st.focalZ ?? 0.86)) * k;
    st.tol += (st.targetTol - (st.tol ?? 0.145)) * k;
    st.apertureMult += (st.targetApertureMult - (st.apertureMult ?? 1.0)) * k;
    st.rackPulse = Math.max(0, (st.rackPulse || 0) - d * 2.4);

    const rackExtra = Math.max(0, Number(ctx.rackFocus) || 0) * 0.24 + Math.max(0, Number(ctx.drumMuteMix) || 0) * 0.18 + st.rackPulse * 0.14;
    const baseDof = Math.max(0, Math.min(2.0, Number(ctx.fxDof) || 0));
    const effStrength = enabled ? Math.min(2.35, baseDof * st.apertureMult * (1.0 + rackExtra)) : 0;

    const commonOpts = { enabled, tol: st.tol, isSoftwareGl: Boolean(ctx.isSoftwareGl) };
    const bgRes = computeLayerOpticalDof(0.12, st.focalZ, effStrength, commonOpts);
    const vinesRes = computeLayerOpticalDof(0.34, st.focalZ, effStrength, commonOpts);
    const leftRes = computeLayerOpticalDof(0.72, st.focalZ, effStrength, commonOpts);
    const rightRes = computeLayerOpticalDof(0.78, st.focalZ, effStrength, commonOpts);
    const centerRes = computeLayerOpticalDof(1.00, st.focalZ, effStrength, commonOpts);
    const fgDuvetRes = computeLayerOpticalDof(1.08, st.focalZ, effStrength, commonOpts);
    const fgPropRes = computeLayerOpticalDof(1.15, st.focalZ, effStrength, commonOpts);

    return {
      enabled,
      mode,
      activeTier: st.activeTier,
      label: st.label,
      focalZ: st.focalZ,
      targetZ: st.targetZ,
      tol: st.tol,
      effStrength,
      rackPulse: st.rackPulse,
      bg: bgRes,
      vines: vinesRes,
      left: leftRes,
      right: rightRes,
      center: centerRes,
      fgDuvet: fgDuvetRes,
      fgProp: fgPropRes
    };
  }

  // =========================================================================
  // 6N. MULTI-SOURCE PER-LAYER 2.5D RIM LIGHTING ENGINE (3 PHYSICAL ROOM LIGHTS)
  // =========================================================================
  const RIM_LIGHT_DIRS = {
    window:        [0.78, -0.62],
    laptop:        [0.16,  0.98],
    haloCenter:    [0.00, -1.00],
    haloLeft:      [0.68, -0.73],
    haloRight:     [-0.68, -0.73],
    haloShiroSolo: [-0.76, -0.65]
  };

  const LAYER_RIM_PROFILES = {
    bg_room:       { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 0.0 },
    center_halo:   { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 0.0 },
    left_iris:     { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloLeft,   thicknessPx: 0.0 },
    center_iris:   { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 0.0 },
    right_iris:    { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloRight,  thicknessPx: 0.0 },
    left_blink:    { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloLeft,   thicknessPx: 0.0 },
    center_blink:  { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 0.0 },
    right_blink:   { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloRight,  thicknessPx: 0.0 },

    bg_vines:      { enabled: true,  win: 0.96, lap: 0.08, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 3.6 },

    left_tail:     { enabled: true,  win: 0.72, lap: 0.56, halo: 0.24, haloDir: RIM_LIGHT_DIRS.haloLeft,   thicknessPx: 3.8 },
    left_ear_L:    { enabled: true,  win: 0.76, lap: 0.24, halo: 0.44, haloDir: RIM_LIGHT_DIRS.haloLeft,   thicknessPx: 3.4 },
    left_ear_R:    { enabled: true,  win: 0.84, lap: 0.24, halo: 0.62, haloDir: RIM_LIGHT_DIRS.haloLeft,   thicknessPx: 3.4 },
    left_hoodie:   { enabled: true,  win: 0.62, lap: 0.84, halo: 0.30, haloDir: RIM_LIGHT_DIRS.haloLeft,   thicknessPx: 3.6 },
    left_head:     { enabled: true,  win: 0.48, lap: 0.38, halo: 0.34, haloDir: RIM_LIGHT_DIRS.haloLeft,   thicknessPx: 2.8 },
    left_bangs:    { enabled: true,  win: 0.76, lap: 0.32, halo: 0.52, haloDir: RIM_LIGHT_DIRS.haloLeft,   thicknessPx: 3.2 },
    left_plush:    { enabled: true,  win: 0.58, lap: 0.94, halo: 0.20, haloDir: RIM_LIGHT_DIRS.haloLeft,   thicknessPx: 3.6 },

    right_tail:    { enabled: true,  win: 1.04, lap: 0.50, halo: 0.22, haloDir: RIM_LIGHT_DIRS.haloRight,  thicknessPx: 3.8 },
    right_backhair:{ enabled: true,  win: 1.08, lap: 0.32, halo: 0.44, haloDir: RIM_LIGHT_DIRS.haloRight,  thicknessPx: 3.4 },
    right_ear_L:   { enabled: true,  win: 1.12, lap: 0.24, halo: 0.56, haloDir: RIM_LIGHT_DIRS.haloRight,  thicknessPx: 3.6 },
    right_ear_R:   { enabled: true,  win: 1.18, lap: 0.24, halo: 0.38, haloDir: RIM_LIGHT_DIRS.haloRight,  thicknessPx: 3.6 },
    right_body:    { enabled: true,  win: 0.92, lap: 0.84, halo: 0.24, haloDir: RIM_LIGHT_DIRS.haloRight,  thicknessPx: 3.6 },
    right_head:    { enabled: true,  win: 0.72, lap: 0.44, halo: 0.30, haloDir: RIM_LIGHT_DIRS.haloRight,  thicknessPx: 2.9 },
    right_bangs:   { enabled: true,  win: 1.08, lap: 0.34, halo: 0.48, haloDir: RIM_LIGHT_DIRS.haloRight,  thicknessPx: 3.4 },

    center_backhair:{ enabled: true, win: 0.86, lap: 0.30, halo: 0.92, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 3.3 },
    center_ear_L:  { enabled: true,  win: 0.88, lap: 0.22, halo: 1.06, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 3.4 },
    center_ear_R:  { enabled: true,  win: 0.96, lap: 0.22, halo: 1.06, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 3.4 },
    center_body:   { enabled: true,  win: 0.64, lap: 0.78, halo: 0.38, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 3.4 },
    center_head:   { enabled: true,  win: 0.56, lap: 0.42, halo: 0.64, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 2.8 },
    center_bangs:  { enabled: true,  win: 0.86, lap: 0.34, halo: 0.98, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 3.2 },

    fg_duvet:      { enabled: true,  win: 0.46, lap: 0.96, halo: 0.14, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 4.2 },
    fg_headphones: { enabled: true,  win: 0.68, lap: 0.88, halo: 0.16, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 3.4 },
    fg_laptop:     { enabled: true,  win: 0.52, lap: 0.44, halo: 0.10, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 3.0 },

    // Solo Cin (10 layers: cyber neon window + overhead neon halo + bottom audio neon bounce)
    solo_cin_bg:         { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 0.0 },
    solo_cin_signature:  { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 0.0 },
    solo_cin_halo:       { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 0.0 },
    solo_cin_x_glitch:   { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 0.0 },
    solo_cin_blink:      { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 0.0 },
    solo_cin_wing_l:     { enabled: true,  win: 0.96, lap: 0.44, halo: 0.98, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 4.0 },
    solo_cin_wing_r:     { enabled: true,  win: 0.96, lap: 0.44, halo: 0.98, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 4.0 },
    solo_cin_wings_hair: { enabled: true,  win: 0.96, lap: 0.44, halo: 0.98, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 4.0 },
    solo_cin_body:       { enabled: true,  win: 0.72, lap: 0.82, halo: 0.46, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 3.8 },
    solo_cin_ear_l:      { enabled: true,  win: 0.62, lap: 0.46, halo: 0.78, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 3.2 },
    solo_cin_ear_r:      { enabled: true,  win: 0.62, lap: 0.46, halo: 0.78, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 3.2 },
    solo_cin_head:       { enabled: true,  win: 0.62, lap: 0.46, halo: 0.78, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 3.2 },
    solo_cin_bangs:      { enabled: true,  win: 0.88, lap: 0.36, halo: 1.04, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 3.6 },
    solo_cin_plush:      { enabled: true,  win: 0.66, lap: 0.96, halo: 0.34, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 4.0 },

    // Solo Rei (9 layers: upper-right moonlit shoji window + soft zenith moonlight + bottom bounce)
    solo_rei_bg:          { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloRight,    thicknessPx: 0.0 },
    solo_rei_signature:   { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloRight,    thicknessPx: 0.0 },
    solo_rei_blink:       { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloRight,    thicknessPx: 0.0 },
    solo_rei_chime:       { enabled: true,  win: 1.12, lap: 0.24, halo: 0.56, haloDir: RIM_LIGHT_DIRS.haloCenter,   thicknessPx: 3.6 },
    solo_rei_backhair:    { enabled: true,  win: 1.14, lap: 0.42, halo: 0.52, haloDir: RIM_LIGHT_DIRS.haloCenter,   thicknessPx: 4.0 },
    solo_rei_body:        { enabled: true,  win: 0.96, lap: 0.82, halo: 0.34, haloDir: RIM_LIGHT_DIRS.haloCenter,   thicknessPx: 3.8 },
    solo_rei_head:        { enabled: true,  win: 0.78, lap: 0.44, halo: 0.42, haloDir: RIM_LIGHT_DIRS.haloCenter,   thicknessPx: 3.2 },
    solo_rei_bangs:       { enabled: true,  win: 1.12, lap: 0.34, halo: 0.62, haloDir: RIM_LIGHT_DIRS.haloCenter,   thicknessPx: 3.6 },
    solo_rei_fg_blossoms: { enabled: true,  win: 1.04, lap: 0.54, halo: 0.38, haloDir: RIM_LIGHT_DIRS.haloCenter,   thicknessPx: 4.4 },

    // Solo Shiro (11 layers: upper-left rainy window & warm star lantern via haloShiroSolo + bottom bounce)
    solo_shiro_bg:         { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloShiroSolo, thicknessPx: 0.0 },
    solo_shiro_window_cat: { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloShiroSolo, thicknessPx: 0.0 },
    solo_shiro_blink:      { enabled: false, win: 0.00, lap: 0.00, halo: 0.00, haloDir: RIM_LIGHT_DIRS.haloShiroSolo, thicknessPx: 0.0 },
    solo_shiro_fg_leaves:  { enabled: true,  win: 0.42, lap: 0.18, halo: 0.98, haloDir: RIM_LIGHT_DIRS.haloShiroSolo, thicknessPx: 3.8 },
    solo_shiro_lantern:    { enabled: true,  win: 0.36, lap: 0.24, halo: 1.08, haloDir: RIM_LIGHT_DIRS.haloCenter,    thicknessPx: 3.6 },
    solo_shiro_body:       { enabled: true,  win: 0.44, lap: 0.84, halo: 0.92, haloDir: RIM_LIGHT_DIRS.haloShiroSolo, thicknessPx: 3.8 },
    solo_shiro_ear_left:   { enabled: true,  win: 0.46, lap: 0.32, halo: 1.12, haloDir: RIM_LIGHT_DIRS.haloShiroSolo, thicknessPx: 3.8 },
    solo_shiro_ear_right:  { enabled: true,  win: 0.68, lap: 0.30, halo: 0.96, haloDir: RIM_LIGHT_DIRS.haloShiroSolo, thicknessPx: 3.8 },
    solo_shiro_head:       { enabled: true,  win: 0.38, lap: 0.42, halo: 0.74, haloDir: RIM_LIGHT_DIRS.haloShiroSolo, thicknessPx: 3.2 },
    solo_shiro_bangs:      { enabled: true,  win: 0.52, lap: 0.34, halo: 1.04, haloDir: RIM_LIGHT_DIRS.haloShiroSolo, thicknessPx: 3.6 },
    solo_shiro_plush:      { enabled: true,  win: 0.46, lap: 0.94, halo: 0.82, haloDir: RIM_LIGHT_DIRS.haloShiroSolo, thicknessPx: 4.0 }
  };

  function getLayerRimProfile(layerId) {
    return LAYER_RIM_PROFILES[layerId] || {
      enabled: false, win: 0, lap: 0, halo: 0, haloDir: RIM_LIGHT_DIRS.haloCenter, thicknessPx: 0
    };
  }

  function computeRimDirectionalWeight(gx, gy, lx, ly, wrap = 0.18, exponent = 1.45) {
    const len = Math.hypot(gx, gy);
    if (len < 0.015) return 0;
    const nx = gx / len;
    const ny = gy / len;
    const ndotl = (nx * lx + ny * ly + wrap) / (1 + wrap);
    const clamped = Math.max(0, Math.min(1, ndotl));
    return Math.pow(clamped, exponent);
  }

  function computeSceneRimLights(ctx = {}) {
    const filtersMaster = ctx.filtersMaster !== false;
    const rawStr = Math.max(0, Math.min(2.0, Number(ctx.fxRimLight) || 0));
    if (!filtersMaster || rawStr <= 0.005) {
      return {
        enabled: false,
        strength: 0,
        winCol: [0, 0, 0],
        lapCol: [0, 0, 0],
        haloCol: [0, 0, 0],
        winAmt: 0,
        lapAmt: 0,
        haloAmt: 0
      };
    }

    const glow = Math.max(0.25, Math.min(2.0, ctx.glow == null ? 1.0 : Number(ctx.glow)));
    const night = Math.max(0, Math.min(1, ctx.nightFactor == null ? 0.85 : Number(ctx.nightFactor)));
    const rayTint = Array.isArray(ctx.rayTint) && ctx.rayTint.length >= 3 ? ctx.rayTint : [0.56, 0.72, 1.00];
    const skyTint = Array.isArray(ctx.skyTint) && ctx.skyTint.length >= 3 ? ctx.skyTint : [0.52, 0.68, 1.04];
    const lightning = Math.max(0, Math.min(1.5, Number(ctx.lightningFlash) || 0));
    const bass = Math.max(0, Math.min(1.5, Number(ctx.bass) || 0));
    const mid = Math.max(0, Math.min(1.5, Number(ctx.mid) || 0));
    const vocal = Math.max(0, Math.min(1.5, Number(ctx.vocal) || 0));
    const high = Math.max(0, Math.min(1.5, Number(ctx.high) || 0));
    const kick = Math.max(0, Math.min(1.5, Number(ctx.kick) || 0));
    const drop = Math.max(0, Math.min(1.5, Number(ctx.drop) || 0));
    const bgLyricDim = Math.max(0, Math.min(1.0, Number(ctx.bgLyricDim) || 0));
    const timeSec = Number(ctx.timeSec) || 0;

    const glowScale = 0.64 + glow * 0.36;
    const silBoost = 1.0 + bgLyricDim * 0.34;
    const masterGain = rawStr * glowScale * silBoost;

    // 1. Window Sky / Circadian / Verse Rim (upper-right)
    const winAmt = Math.min(1.45, (0.46 + (1.0 - night) * 0.14 + high * 0.18 + drop * 0.14 + lightning * 0.55) * 0.92);
    const winR = Math.min(1.18, (rayTint[0] * 0.62 + skyTint[0] * 0.38 + lightning * 0.42));
    const winG = Math.min(1.18, (rayTint[1] * 0.62 + skyTint[1] * 0.38 + lightning * 0.46));
    const winB = Math.min(1.22, (rayTint[2] * 0.62 + skyTint[2] * 0.38 + lightning * 0.54));

    // 2. Foreground Laptop Audio-Reactive Rim (bottom-front neon cyan -> violet-magenta on drops/bass)
    const musicLift = Math.min(0.88, bass * 0.34 + mid * 0.22 + vocal * 0.20 + kick * 0.26 + drop * 0.18);
    const lapAmt = Math.min(1.38, (0.30 + night * 0.18 + musicLift * 0.68));
    const neonShift = Math.min(1.0, bass * 0.45 + drop * 0.55 + vocal * 0.25);
    const lapR = 0.46 + neonShift * 0.46;
    const lapG = 0.78 - neonShift * 0.18 + mid * 0.08;
    const lapB = 1.00;

    // 3. Cinnamley Halo Rim (overhead pearl-lavender shimmer)
    const haloWave = 0.94 + 0.06 * Math.sin(timeSec * 2.1);
    const haloAmt = Math.min(1.35, (0.44 + night * 0.12 + vocal * 0.22 + high * 0.10) * haloWave);
    const haloR = 0.84 + vocal * 0.08;
    const haloG = 0.78 + high * 0.08;
    const haloB = 1.00;

    return {
      enabled: true,
      strength: Math.min(1.9, masterGain),
      winCol:  [winR * winAmt,   winG * winAmt,   winB * winAmt],
      lapCol:  [lapR * lapAmt,   lapG * lapAmt,   lapB * lapAmt],
      haloCol: [haloR * haloAmt, haloG * haloAmt, haloB * haloAmt],
      winAmt:  Math.min(1.5, winAmt * rawStr),
      lapAmt:  Math.min(1.5, lapAmt * rawStr),
      haloAmt: Math.min(1.5, haloAmt * rawStr)
    };
  }

  function computeLayerRimUniforms(layerId, sceneRim, box, layerScale = 1.0, aspect = 16 / 9) {
    const prof = getLayerRimProfile(layerId);
    if (!prof.enabled || !sceneRim || !sceneRim.enabled || sceneRim.strength <= 0.005) {
      return {
        enabled: false,
        str: 0,
        winRgb: [0, 0, 0],
        lapRgb: [0, 0, 0],
        haloRgb: [0, 0, 0],
        haloDir: prof.haloDir || RIM_LIGHT_DIRS.haloCenter,
        stepUv: [0.002, 0.002]
      };
    }

    const sc = Math.max(0.45, Number(layerScale) || 1.0);
    const asp = Math.max(0.5, Number(aspect) || (16 / 9));
    const bw = Math.max(0.06, box ? (box[2] - box[0]) : 1.0);
    const bh = Math.max(0.06, box ? (box[3] - box[1]) : 1.0);
    // Screen-consistent rim thickness normalized to 900px vertical reference
    const screenHFrac = (prof.thicknessPx / 900.0);
    const stepV = Math.max(0.0012, Math.min(0.018, screenHFrac / (bh * sc)));
    const stepU = Math.max(0.0012, Math.min(0.018, (screenHFrac / asp) / (bw * sc)));

    return {
      enabled: true,
      str: sceneRim.strength,
      winRgb: [
        Math.min(1.35, sceneRim.winCol[0] * prof.win),
        Math.min(1.35, sceneRim.winCol[1] * prof.win),
        Math.min(1.35, sceneRim.winCol[2] * prof.win)
      ],
      lapRgb: [
        Math.min(1.35, sceneRim.lapCol[0] * prof.lap),
        Math.min(1.35, sceneRim.lapCol[1] * prof.lap),
        Math.min(1.35, sceneRim.lapCol[2] * prof.lap)
      ],
      haloRgb: [
        Math.min(1.35, sceneRim.haloCol[0] * prof.halo),
        Math.min(1.35, sceneRim.haloCol[1] * prof.halo),
        Math.min(1.35, sceneRim.haloCol[2] * prof.halo)
      ],
      haloDir: prof.haloDir,
      stepUv: [stepU, stepV]
    };
  }

  // =========================================================================
  // 6O. DEPTH-INTERLEAVED 3D ROOM ATMOSPHERE & WINDOW CLOUD-SHADOW GOBO ENGINE
  // =========================================================================
  const ATMOS_DEPTH_TIERS = [
    { id: 'back',  zPlane: 0.48, opticalZ: 0.36, count: 22 },
    { id: 'mid',   zPlane: 0.85, opticalZ: 0.72, count: 20 },
    { id: 'front', zPlane: 1.14, opticalZ: 1.06, count: 14 }
  ];

  const LAYER_GOBO_WEIGHTS = {
    bg_room: 0.0,
    center_halo: 0.0,
    left_iris: 0.0, center_iris: 0.0, right_iris: 0.0,
    // Closed eyelids MUST match their parent *_head gobo weight identically so cloud-shadow
    // shading never outlines the blink skin patch over the face!
    left_blink: 0.44, center_blink: 0.46, right_blink: 0.50,
    bg_vines: 0.86,
    left_head: 0.44, center_head: 0.46, right_head: 0.50,
    left_bangs: 0.82, center_bangs: 0.86, right_bangs: 0.96,
    left_ear_L: 0.80, left_ear_R: 0.84,
    center_ear_L: 0.88, center_ear_R: 0.92,
    right_ear_L: 0.98, right_ear_R: 1.04,
    left_hoodie: 0.90, left_plush: 0.86, left_tail: 0.82,
    center_backhair: 0.88, center_body: 0.92,
    right_backhair: 0.98, right_body: 0.98, right_tail: 0.94,
    fg_duvet: 1.00, fg_headphones: 0.84, fg_laptop: 0.64,
    // Solo scenes (face-safe head weights; *_blink matches parent *_head gobo identically)
    solo_cin_bg: 0.0, solo_cin_signature: 0.0, solo_cin_halo: 0.0, solo_cin_x_glitch: 0.0, solo_cin_blink: 0.44,
    solo_cin_wing_l: 0.92, solo_cin_wing_r: 0.92, solo_cin_wings_hair: 0.92, solo_cin_body: 0.90,
    solo_cin_ear_l: 0.44, solo_cin_ear_r: 0.44, solo_cin_head: 0.44, solo_cin_bangs: 0.84, solo_cin_plush: 0.92,
    solo_rei_bg: 0.0, solo_rei_signature: 0.0, solo_rei_blink: 0.46,
    solo_rei_chime: 0.88, solo_rei_backhair: 0.98, solo_rei_body: 0.96, solo_rei_head: 0.46, solo_rei_bangs: 0.92, solo_rei_fg_blossoms: 0.96,
    solo_shiro_bg: 0.0, solo_shiro_window_cat: 0.0, solo_shiro_blink: 0.42,
    solo_shiro_fg_leaves: 0.88, solo_shiro_lantern: 0.68, solo_shiro_body: 0.90,
    solo_shiro_ear_left: 0.86, solo_shiro_ear_right: 0.88, solo_shiro_head: 0.42, solo_shiro_bangs: 0.82, solo_shiro_plush: 0.90
  };

  function getLayerGoboWeight(layerId) {
    return Object.prototype.hasOwnProperty.call(LAYER_GOBO_WEIGHTS, layerId)
      ? LAYER_GOBO_WEIGHTS[layerId]
      : 0.0;
  }

  function evaluateWindowGoboAt(screenX, screenY, cloudScroll = 0, causticAmt = 0, shadowDepth = 0.14, timeSec = 0) {
    const diag = screenX * 0.74 + screenY * 0.67;
    const across = screenX * 0.67 - screenY * 0.74;
    const cloudA = 0.5 + 0.5 * Math.sin(diag * 4.2 - cloudScroll * 0.42 + Math.sin(across * 3.1 + cloudScroll * 0.18) * 0.65);
    const cloudB = 0.5 + 0.5 * Math.sin(diag * 7.8 + across * 2.4 - cloudScroll * 0.68 + 1.7);
    const cloudMask = cloudA * 0.64 + cloudB * 0.36;
    const shaft = Math.pow(0.5 + 0.5 * Math.sin(across * 11.5 + diag * 1.4 - cloudScroll * 0.22), 2.2);
    const rawProx = (screenX * 0.68 + (1.0 - screenY) * 0.52 - 0.05) / 0.87;
    const tProx = Math.max(0, Math.min(1, rawProx));
    const winProx = tProx * tProx * (3 - 2 * tProx);
    const lightBand = Math.max(0, Math.min(1, (cloudMask * 0.68 + shaft * 0.48) * (0.48 + 0.52 * winProx)));
    let caustic = 0;
    if (causticAmt > 0.01) {
      const c1 = Math.sin(screenX * 38.0 + Math.sin(screenY * 22.0 - timeSec * 2.1) * 1.8);
      const c2 = Math.sin(screenY * 46.0 - timeSec * 2.8 + Math.sin(screenX * 26.0 + timeSec * 0.9) * 1.4);
      caustic = Math.pow(Math.max(0, (c1 * c2) * 0.5 + 0.5), 4.0) * causticAmt * winProx;
    }
    const cloudDip = Math.min(0.24, (1.0 - lightBand) * shadowDepth);
    return { lightBand, winProx, caustic, cloudDip };
  }

  function createDepthAtmosState(seed = 1337) {
    let s = (seed >>> 0) || 1337;
    const rand = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const particles = [];
    for (let ti = 0; ti < ATMOS_DEPTH_TIERS.length; ti++) {
      const count = ATMOS_DEPTH_TIERS[ti].count;
      for (let i = 0; i < count; i++) {
        particles.push({
          tier: ti,
          x: rand(),
          y: rand(),
          vx: -0.014 - rand() * 0.022 * (0.7 + ti * 0.45),
          vy: (rand() - 0.46) * 0.016,
          size: 2.2 + rand() * 3.8,
          alpha: 0.24 + rand() * 0.46,
          phase: rand() * Math.PI * 2,
          speed: 0.65 + rand() * 0.95,
          rot: rand() * Math.PI * 2,
          vrot: (rand() - 0.5) * 1.4,
          kind: (i % 3)
        });
      }
    }
    return { cloudScroll: 0, particles };
  }

  function stepDepthAtmosState(st, dt, ctx = {}) {
    const safeDt = Math.max(0.001, Math.min(0.1, Number(dt) || 0.016));
    const filtersMaster = ctx.filtersMaster !== false;
    const rawStr = Math.max(0, Math.min(2.0, Number(ctx.fxDepthAtmos) || 0));
    const particlesOn = ctx.particles !== false;
    if (!filtersMaster || rawStr <= 0.005) {
      return {
        enabled: false,
        strength: 0,
        weatherMode: ctx.weatherMode || 'clear',
        nightFactor: ctx.nightFactor == null ? 0.8 : Number(ctx.nightFactor),
        rayTint: [0, 0, 0],
        rayAlpha: 0,
        activeCounts: [0, 0, 0],
        totalActive: 0,
        gobo: { enabled: false, amt: 0, tint: [0, 0, 0], cloudScroll: st ? st.cloudScroll : 0, causticAmt: 0, shadowDepth: 0 }
      };
    }

    const weatherMode = String(ctx.weatherMode || 'clear');
    const weatherInt = Math.max(0, Math.min(1.5, ctx.weatherIntensity == null ? 1.0 : Number(ctx.weatherIntensity)));
    const night = Math.max(0, Math.min(1, ctx.nightFactor == null ? 0.85 : Number(ctx.nightFactor)));
    const rayTint = Array.isArray(ctx.rayTint) && ctx.rayTint.length >= 3 ? ctx.rayTint : [0.62, 0.78, 1.0];
    const skyTint = Array.isArray(ctx.skyTint) && ctx.skyTint.length >= 3 ? ctx.skyTint : [0.52, 0.68, 1.04];
    const breezeX = Math.max(-1.5, Math.min(1.5, Number(ctx.breezeX) || 0));
    const bass = Math.max(0, Math.min(1.5, Number(ctx.bass) || 0));
    const vocal = Math.max(0, Math.min(1.5, Number(ctx.vocal) || 0));
    const high = Math.max(0, Math.min(1.5, Number(ctx.high) || 0));
    const bgLyricDim = Math.max(0, Math.min(1.0, Number(ctx.bgLyricDim) || 0));
    const reduced = Boolean(ctx.reducedMotion);
    const isSoftGl = Boolean(ctx.isSoftwareGl);

    const motionScale = reduced ? 0.30 : 1.0;
    const cloudSpeed = (weatherMode === 'rain' ? 1.55 : (weatherMode === 'sakura' ? 1.15 : 0.72)) * (0.75 + weatherInt * 0.35);
    st.cloudScroll += safeDt * cloudSpeed * motionScale;

    const countMul = (particlesOn ? 1.0 : 0.0) * (isSoftGl ? 0.62 : 1.0) * (reduced ? 0.55 : 1.0) * Math.min(1.0, 0.55 + rawStr * 0.45);
    const activeCounts = ATMOS_DEPTH_TIERS.map((t) => Math.round(t.count * countMul));

    // Advance 3-tier particles along unified room breeze + weather physics
    const driftFall = weatherMode === 'snow' ? 0.042 : (weatherMode === 'sakura' ? 0.036 : (weatherMode === 'rain' ? 0.022 : -0.004));
    const audioFloat = (vocal * 0.014 + bass * 0.010) * motionScale;
    const tierDrawn = [0, 0, 0];
    for (let i = 0; i < st.particles.length; i++) {
      const p = st.particles[i];
      const ti = p.tier;
      if (tierDrawn[ti] >= activeCounts[ti]) continue;
      tierDrawn[ti]++;
      const depthSpd = 0.65 + ti * 0.42;
      const windPush = (-0.012 + breezeX * 0.028) * depthSpd;
      const flutter = Math.sin(st.cloudScroll * 1.4 + p.phase) * 0.008 * depthSpd;
      // Heavier near-field dust takes longer to reverse when the wind turns.
      const response = -Math.expm1(-safeDt * (4.8 - ti*1.25));
      p.driftX = (p.driftX || 0) + (windPush + flutter - (p.driftX || 0))*response;
      p.lift = (p.lift || 0) + (audioFloat - (p.lift || 0))*response;
      p.x += (p.vx * 0.55 + p.driftX) * safeDt * motionScale;
      p.y += (p.vy * 0.45 + driftFall * depthSpd * (0.65 + weatherInt * 0.35) - p.lift * (ti === 0 ? 0.4 : 0.8)) * safeDt * motionScale;
      p.rot += p.vrot * safeDt * motionScale;
      if (p.x < -0.06) p.x += 1.12;
      else if (p.x > 1.06) p.x -= 1.12;
      if (p.y < -0.06) p.y += 1.12;
      else if (p.y > 1.06) p.y -= 1.12;
    }

    const goboTint = [
      Math.min(1.18, rayTint[0] * 0.68 + skyTint[0] * 0.32),
      Math.min(1.18, rayTint[1] * 0.68 + skyTint[1] * 0.32),
      Math.min(1.22, rayTint[2] * 0.68 + skyTint[2] * 0.32)
    ];
    const causticAmt = weatherMode === 'rain' ? Math.min(1.0, 0.52 + weatherInt * 0.42) : (weatherMode === 'sakura' ? 0.14 : 0.0);
    const shadowDepth = weatherMode === 'rain' ? 0.18 : (weatherMode === 'clear' ? (0.11 + (1 - night) * 0.05) : 0.14);
    const goboAmt = Math.min(1.6, rawStr * (0.72 + high * 0.12 + vocal * 0.08) * (1.0 - bgLyricDim * 0.45));
    const rayAlpha = Math.min(0.24, (0.085 + (1 - night) * 0.045 + high * 0.028) * rawStr * (weatherMode === 'rain' ? 0.62 : 1.0) * (1.0 - bgLyricDim * 0.55));

    return {
      enabled: true,
      strength: rawStr,
      weatherMode,
      nightFactor: night,
      rayTint: goboTint,
      rayAlpha,
      activeCounts,
      totalActive: activeCounts[0] + activeCounts[1] + activeCounts[2],
      gobo: {
        enabled: goboAmt > 0.005,
        amt: goboAmt,
        tint: goboTint,
        cloudScroll: st.cloudScroll,
        causticAmt,
        shadowDepth
      }
    };
  }

  function computeLayerGoboUniforms(layerId, atmosSnap) {
    const w = getLayerGoboWeight(layerId);
    if (w <= 0.001 || !atmosSnap || !atmosSnap.enabled || !atmosSnap.gobo || !atmosSnap.gobo.enabled) {
      return { enabled: false, amt: 0, tint: [0, 0, 0], params: [0, 0, 0, 1] };
    }
    const g = atmosSnap.gobo;
    return {
      enabled: true,
      amt: Math.min(1.65, g.amt * w),
      tint: g.tint,
      params: [g.cloudScroll, g.causticAmt, g.shadowDepth, 1.0]
    };
  }

  function createProceduralAmbientEngine() {
    let ctx = null;
    let ready = false;
    let rainGain = null, windGain = null, purrGain = null, vinylGain = null;
    let windFilter = null, purrLfo = null;

    function createNoiseBuffer(audioContext, seconds, mode) {
      const len = Math.floor(audioContext.sampleRate * seconds);
      const buf = audioContext.createBuffer(2, len, audioContext.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const out = buf.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        let lastBrown = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          if (mode === 'brown') {
            lastBrown = (lastBrown + 0.02 * white) / 1.02;
            out[i] = Math.max(-1, Math.min(1, lastBrown * 3.2));
          } else if (mode === 'vinyl') {
            b0 = 0.997 * b0 + white * 0.029;
            const crackle = (Math.random() > 0.99935) ? (Math.random() * 0.22 - 0.11) : 0;
            out[i] = Math.max(-1, Math.min(1, b0 * 0.38 + crackle));
          } else {
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            b4 = 0.55000 * b4 + white * 0.5329522;
            b5 = -0.7616 * b5 - white * 0.0168980;
            const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
            b6 = white * 0.115926;
            const dropTick = (Math.random() > 0.9982) ? (Math.random() * 0.16) : 0;
            out[i] = Math.max(-1, Math.min(1, pink + dropTick));
          }
        }
      }
      return buf;
    }

    function ensureInit() {
      if (ready) {
        if (ctx && ctx.state === 'suspended') { ctx.resume().catch(() => {}); }
        return true;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ctx = audioCtx || new AC();
        if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); }

        const masterNode = ctx.createGain();
        masterNode.gain.value = 0.90;
        masterNode.connect(ctx.destination);

        // 1. Window Rain (soft dual-band pink noise + tiny droplet impulses)
        const rainSrc = ctx.createBufferSource();
        rainSrc.buffer = createNoiseBuffer(ctx, 4.0, 'pink');
        rainSrc.loop = true;
        const rainHp = ctx.createBiquadFilter();
        rainHp.type = 'highpass';
        rainHp.frequency.value = 420;
        const rainLp = ctx.createBiquadFilter();
        rainLp.type = 'lowpass';
        rainLp.frequency.value = 2850;
        rainGain = ctx.createGain();
        rainGain.gain.value = 0;
        rainSrc.connect(rainHp).connect(rainLp).connect(rainGain).connect(masterNode);
        rainSrc.start();

        // 2. Soft Night Breeze (warm brown noise with slow breathing filter)
        const windSrc = ctx.createBufferSource();
        windSrc.buffer = createNoiseBuffer(ctx, 5.0, 'brown');
        windSrc.loop = true;
        windFilter = ctx.createBiquadFilter();
        windFilter.type = 'lowpass';
        windFilter.frequency.value = 340;
        windFilter.Q.value = 1.4;
        windGain = ctx.createGain();
        windGain.gain.value = 0;
        windSrc.connect(windFilter).connect(windGain).connect(masterNode);
        windSrc.start();

        // 3. Cozy Kemono Purr (soft 27Hz + 54Hz harmonic purr modulated gently at 0.34Hz)
        const purrOsc1 = ctx.createOscillator();
        purrOsc1.type = 'sine';
        purrOsc1.frequency.value = 27.5;
        const purrOsc2 = ctx.createOscillator();
        purrOsc2.type = 'triangle';
        purrOsc2.frequency.value = 55.0;
        const purrOsc2Gain = ctx.createGain();
        purrOsc2Gain.gain.value = 0.24;
        const purrLp = ctx.createBiquadFilter();
        purrLp.type = 'lowpass';
        purrLp.frequency.value = 115;
        const purrBreathGain = ctx.createGain();
        purrBreathGain.gain.value = 0.65;
        purrLfo = ctx.createOscillator();
        purrLfo.type = 'sine';
        purrLfo.frequency.value = 0.34;
        const purrLfoDepth = ctx.createGain();
        purrLfoDepth.gain.value = 0.30;
        purrLfo.connect(purrLfoDepth).connect(purrBreathGain.gain);
        purrGain = ctx.createGain();
        purrGain.gain.value = 0;
        purrOsc1.connect(purrLp);
        purrOsc2.connect(purrOsc2Gain).connect(purrLp);
        purrLp.connect(purrBreathGain).connect(purrGain).connect(masterNode);
        purrOsc1.start();
        purrOsc2.start();
        purrLfo.start();

        // 4. Warm Lo-Fi Vinyl Bed (delicate soft tape hiss + sparse gentle crackle)
        const vinylSrc = ctx.createBufferSource();
        vinylSrc.buffer = createNoiseBuffer(ctx, 4.5, 'vinyl');
        vinylSrc.loop = true;
        const vinylBp = ctx.createBiquadFilter();
        vinylBp.type = 'bandpass';
        vinylBp.frequency.value = 1650;
        vinylBp.Q.value = 0.7;
        vinylGain = ctx.createGain();
        vinylGain.gain.value = 0;
        vinylSrc.connect(vinylBp).connect(vinylGain).connect(masterNode);
        vinylSrc.start();

        ready = true;
        return true;
      } catch (_) {
        return false;
      }
    }

    return {
      update(targets, tSec) {
        if (!targets || !targets.active) {
          if (ready && ctx) {
            const now = ctx.currentTime;
            if (rainGain)  rainGain.gain.setTargetAtTime(0, now, 0.28);
            if (windGain)  windGain.gain.setTargetAtTime(0, now, 0.28);
            if (purrGain)  purrGain.gain.setTargetAtTime(0, now, 0.28);
            if (vinylGain) vinylGain.gain.setTargetAtTime(0, now, 0.28);
          }
          return;
        }
        if (!ensureInit() || !ctx) return;
        const now = ctx.currentTime;
        if (rainGain)  rainGain.gain.setTargetAtTime(targets.rain * 0.55, now, 0.35);
        if (windGain)  windGain.gain.setTargetAtTime(targets.wind * 0.42, now, 0.45);
        if (purrGain)  purrGain.gain.setTargetAtTime(targets.purr * 0.36, now, 0.30);
        if (vinylGain) vinylGain.gain.setTargetAtTime(targets.vinyl * 0.28, now, 0.35);
        if (windFilter) {
          const driftHz = 270 + Math.sin(tSec * 0.14) * 95 + Math.cos(tSec * 0.07) * 45;
          windFilter.frequency.setTargetAtTime(driftHz, now, 0.4);
        }
      }
    };
  }

  const companionLifeState = createCompanionLifeState();
  const ambientSoundEngine = createProceduralAmbientEngine();
  let lastPointerMoveSec = 0;
  let lastAmbientMix = { active: false, master: 0, duckFactor: 1, rain: 0, wind: 0, purr: 0, vinyl: 0 };

  const blinkState = {
    left:   { active: false, elapsed: 0, dur: 0.54, wait: 2.8, doublePending: false, val: 0, override: null },
    center: { active: false, elapsed: 0, dur: 0.56, wait: 1.6, doublePending: false, val: 0, override: null },
    right:  { active: false, elapsed: 0, dur: 0.52, wait: 4.3, doublePending: false, val: 0, override: null }
  };

  // Independent per-character micro-saccade & affectionate petting state
  const eyeLifeState = {
    left:   { sacX: 0.0004, sacY: 0.0001, sacWait: 2.1, petLevel: 0, lastPetDx: 0, gx: 0, gy: 0 },
    center: { sacX: 0.0000, sacY: 0.0000, sacWait: 3.0, petLevel: 0, lastPetDx: 0, gx: 0, gy: 0 },
    right:  { sacX: -0.0004, sacY: 0.0001, sacWait: 2.6, petLevel: 0, lastPetDx: 0, gx: 0, gy: 0 }
  };

  function stepEyeLife(charKey, dt, mouseX, mouseY, holdVal, petDx, enabled, socialGlanceX = 0) {
    const el = eyeLifeState[charKey];
    const spX = charKey === 'left' ? springs.lGazeX : (charKey === 'center' ? springs.cGazeX : springs.rGazeX);
    const spY = charKey === 'left' ? springs.lGazeY : (charKey === 'center' ? springs.cGazeY : springs.rGazeY);
    if (!el || !spX || !spY) return { gx: 0, gy: 0, petClose: 0, lidFollow: 0 };

    // Smooth petting activity detector: stroking left/right while holding builds cozy bliss smoothly
    const strokeVel = holdVal > 0.25 ? Math.min(1.0, Math.abs(petDx - el.lastPetDx) / Math.max(0.008, dt) * 0.45) : 0;
    el.lastPetDx = petDx;
    const petTarget = holdVal > 0.25 ? Math.min(1.0, Math.max(strokeVel, Math.abs(petDx) * 0.72)) : 0;
    const petRate = petTarget > el.petLevel ? 2.6 : 1.9;
    el.petLevel += (petTarget - el.petLevel) * (1 - Math.exp(-dt * petRate));
    if (el.petLevel < 0.002 && petTarget === 0) el.petLevel = 0;

    if (!enabled) {
      el.gx = spX.step(0, dt);
      el.gy = spY.step(0, dt);
      return { gx: el.gx, gy: el.gy, petClose: 0, lidFollow: 0 };
    }

    // Natural per-character micro-saccades (glancing gently toward friends, viewer, or moonlight window)
    el.sacWait -= dt;
    if (el.sacWait <= 0) {
      el.sacWait = 2.2 + Math.random() * 2.8;
      const roll = Math.random();
      if (roll < 0.42) {
        // Soft direct eye contact with viewer
        el.sacX = (Math.random() - 0.5) * 0.0005;
        el.sacY = (Math.random() - 0.5) * 0.0003;
      } else if (roll < 0.72) {
        // Gentle side glance toward room / companion
        const bias = charKey === 'left' ? 0.0009 : (charKey === 'right' ? -0.0009 : (Math.random() < 0.5 ? -0.0008 : 0.0008));
        el.sacX = bias + (Math.random() - 0.5) * 0.0005;
        el.sacY = (Math.random() - 0.45) * 0.0006;
      } else {
        // Dreamy glance slightly toward upper-right moonlit window
        el.sacX = 0.0008 + Math.random() * 0.0005;
        el.sacY = -0.0005 - Math.random() * 0.0004;
      }
    }

    // When held/focused, character smoothly locks warm eye contact toward user/pointer
    const sacWeight = 1.0 - holdVal * 0.85;
    const rawTx = mouseX * (0.0019 + holdVal * 0.0007) + (el.sacX + socialGlanceX) * sacWeight;
    const rawTy = mouseY * (0.0012 + holdVal * 0.0004) + el.sacY * sacWeight;
    const [tx, ty] = clampGazeOffset(rawTx, rawTy);
    el.gx = spX.step(tx, dt);
    el.gy = spY.step(ty, dt);
    const [gx, gy] = clampGazeOffset(el.gx, el.gy);
    return {
      gx,
      gy,
      petClose: computePettingEyeClose(holdVal, el.petLevel),
      lidFollow: computeLidFollow(gy, true)
    };
  }

  function triggerCharBlink(charKey, durSec = 0.54) {
    const st = blinkState[charKey];
    if (!st) return;
    st.active = true;
    st.elapsed = 0;
    const spd = Math.max(0.5, Math.min(1.8, cfg.blinkSpeed || 1.0));
    st.dur = Math.max(0.28, Math.min(1.25, durSec / spd));
    st.doublePending = false;
  }

  function stepBlinkCharacter(charKey, dt) {
    const st = blinkState[charKey];
    if (!st) return 0;
    if (st.override !== null && Number.isFinite(st.override)) {
      st.val = Math.max(0, Math.min(1, st.override));
      return st.val;
    }
    if (!cfg.eyeLife) {
      st.active = false;
      st.val = 0;
      return 0;
    }
    const spd = Math.max(0.5, Math.min(1.8, cfg.blinkSpeed || 1.0));
    if (st.active) {
      st.elapsed += dt * spd;
      const normT = st.elapsed / st.dur;
      if (normT >= 1.0) {
        st.active = false;
        st.elapsed = 0;
        st.val = 0;
        if (st.doublePending) {
          st.doublePending = false;
          st.wait = 0.24 + Math.random() * 0.12;
        } else {
          st.wait = 3.5 + Math.random() * 3.5;
        }
      } else {
        st.val = computeBlinkEnvelope(normT);
      }
    } else {
      st.val = 0;
      st.wait -= dt;
      if (st.wait <= 0) {
        st.active = true;
        st.elapsed = 0;
        st.dur = 0.48 + Math.random() * 0.12; // 480-600ms base: slow, graceful eye narrowing + invisible crossfade
        st.doublePending = Math.random() < 0.12;
      }
    }
    return st.val;
  }

  window.__KEMONO_BLINK__ = {
    state: blinkState,
    eyeLife: eyeLifeState,
    trigger: (ch, dur) => {
      if (ch === 'all') {
        ['left', 'center', 'right'].forEach(k => triggerCharBlink(k, dur));
      } else {
        triggerCharBlink(ch, dur);
      }
    },
    setOverride: (ch, val) => {
      const keys = ch === 'all' ? ['left', 'center', 'right'] : [ch];
      keys.forEach(k => {
        if (blinkState[k]) blinkState[k].override = (val === null || val === undefined) ? null : Number(val);
      });
    },
    computeBlinkBlend,
    combineBlinkAndExpression
  };

  // Autonomous kemono micro-behaviors (independent ear twitches, happy tail flicks & traveling breeze gusts)
  const kemonoLife = {
    earWait:   { left: 4.2, center: 3.1, right: 5.4 },
    tailWait:  { left: 5.8, right: 6.7 },
    breezeWait: 4.5
  };

  // Interactive prop feedback timers (headphones LED overdrive, laptop holographic EQ sweep, halo chime rings)
  const propFx = {
    hpBoost: 0,
    laptopSweep: -1,
    haloChimes: [],
    plushPop: 0
  };

  function stepKemonoMicroBehavior(dt, t, springScale) {
    const s = Math.max(0.2, Math.min(1.8, Number(springScale) || 1.0));
    // Independent spontaneous kemono ear twitches
    for (const key of ['left', 'center', 'right']) {
      kemonoLife.earWait[key] -= dt;
      if (kemonoLife.earWait[key] <= 0) {
        kemonoLife.earWait[key] = 3.8 + Math.random() * 4.8;
        const pickLeft = Math.random() < 0.5;
        const dir = Math.random() < 0.5 ? 1 : -1;
        if (key === 'left') {
          (pickLeft ? springs.lEarL : springs.lEarR).impulse(dir * (0.20 + Math.random() * 0.14) * s);
        } else if (key === 'center') {
          (pickLeft ? springs.cEarL : springs.cEarR).impulse(dir * (0.22 + Math.random() * 0.16) * s);
        } else {
          // Rei's tall fox ear has crisp curious perks
          (pickLeft ? springs.rEarL : springs.rEarR).impulse(dir * (0.24 + Math.random() * 0.18) * s);
        }
      }
    }
    // Occasional playful tail swishes
    for (const key of ['left', 'right']) {
      kemonoLife.tailWait[key] -= dt;
      if (kemonoLife.tailWait[key] <= 0) {
        kemonoLife.tailWait[key] = 5.2 + Math.random() * 5.6;
        const dir = Math.random() < 0.5 ? 1 : -1;
        if (key === 'left') springs.lTail.impulse(dir * (0.28 + Math.random() * 0.18) * s);
        else springs.rTail.impulse(dir * (0.30 + Math.random() * 0.20) * s);
      }
    }
    // Gentle periodic room breeze gusts from the window
    kemonoLife.breezeWait -= dt;
    if (kemonoLife.breezeWait <= 0) {
      kemonoLife.breezeWait = 6.0 + Math.random() * 6.5;
      springs.breeze.impulse(0.65 + Math.random() * 0.55);
    }
    // Decay interactive prop effects
    if (propFx.hpBoost > 0.001) propFx.hpBoost = Math.max(0, propFx.hpBoost - dt * 1.45);
    if (propFx.plushPop > 0.001) propFx.plushPop = Math.max(0, propFx.plushPop - dt * 1.85);
    if (propFx.laptopSweep >= 0) {
      propFx.laptopSweep += dt * 1.85;
      if (propFx.laptopSweep > 1.35) propFx.laptopSweep = -1;
    }
    for (let i = propFx.haloChimes.length - 1; i >= 0; i--) {
      const hc = propFx.haloChimes[i];
      hc.p += dt * 1.15;
      if (hc.p >= 1.0) propFx.haloChimes.splice(i, 1);
    }
  }

  function triggerPropReaction(propId) {
    if (propId === 'headphones') {
      springs.propHeadphones.impulse(0.75);
      springs.fgPhone.impulse(0.55);
      propFx.hpBoost = 1.0;
      socialBond.affection.left = Math.min(1.0, socialBond.affection.left + 0.16);
      if (phoneRipples.length < 7) {
        phoneRipples.push({ r: 0.016, alpha: 0.86 });
        phoneRipples.push({ r: 0.006, alpha: 0.62 });
      }
    } else if (propId === 'laptop') {
      springs.propLaptop.impulse(0.72);
      springs.fgLaptop.impulse(0.48);
      propFx.laptopSweep = 0.0;
      socialBond.affection.right = Math.min(1.0, socialBond.affection.right + 0.16);
      for (let k = 0; k < 14; k++) {
        audioState.eqPeak[k] = Math.max(audioState.eqPeak[k], 0.55 + Math.sin(k * 0.55) * 0.25);
      }
    } else if (propId === 'plush') {
      springs.plushSquish.impulse(0.52);
      springs.plushTilt.impulse((Math.random() < 0.5 ? 1 : -1) * 0.28);
      propFx.plushPop = 1.0;
      socialBond.affection.left = Math.min(1.0, socialBond.affection.left + 0.22);
    } else if (propId === 'halo') {
      springs.haloRipple.impulse(0.65);
      springs.cHaloY.impulse(-0.045);
      springs.cHaloR.impulse(0.22);
      socialBond.affection.center = Math.min(1.0, socialBond.affection.center + 0.22);
      if (propFx.haloChimes.length < 3) propFx.haloChimes.push({ p: 0 });
    } else if (propId === 'window') {
      springs.breeze.impulse(prefersReducedMotion ? 0.35 : 0.95);
      socialBond.windowPulse = 1.0;
      windowWeatherState.windTilt = Math.max(-0.42, Math.min(0.32, windowWeatherState.windTilt - 0.14));
      if (cfg.weatherMode === 'clear' && smoothAtmos.starVisibility > 0.30 && !prefersReducedMotion && windowWeatherState.meteor) {
        const m = windowWeatherState.meteor;
        m.active = true;
        m.p = 0;
        m.x = 0.66 + Math.random() * 0.26;
        m.y = 0.06 + Math.random() * 0.18;
        m.dx = -0.36 - Math.random() * 0.14;
        m.dy = 0.20 + Math.random() * 0.10;
        m.dur = 0.72;
      }
    }
  }

  // Per-layer physical cast-shadow profile:
  // Window light comes from upper-right -> shadows fall smoothly down-left (-dx, -dy in NDC)
  const SHADOW_PROFILES = {
    left_tail:       { dx: -0.020, dy: -0.018, alpha: 0.34, blur: 0.024 },
    left_hoodie:     { dx: -0.022, dy: -0.018, alpha: 0.36, blur: 0.022 },
    left_plush:      { dx: -0.012, dy: -0.014, alpha: 0.30, blur: 0.016 },
    left_head:       { dx: -0.011, dy: -0.018, alpha: 0.42, blur: 0.016 },
    right_tail:      { dx: -0.022, dy: -0.018, alpha: 0.30, blur: 0.024 },
    right_body:      { dx: -0.022, dy: -0.018, alpha: 0.36, blur: 0.022 },
    right_head:      { dx: -0.013, dy: -0.019, alpha: 0.42, blur: 0.015 },
    center_backhair: { dx: -0.026, dy: -0.022, alpha: 0.40, blur: 0.020 },
    center_body:     { dx: -0.024, dy: -0.020, alpha: 0.42, blur: 0.020 },
    center_ear_L:    { dx: -0.008, dy: -0.012, alpha: 0.32, blur: 0.022 },
    center_ear_R:    { dx: -0.008, dy: -0.012, alpha: 0.32, blur: 0.022 },
    center_head:     { dx: -0.011, dy: -0.018, alpha: 0.46, blur: 0.016 },
    fg_duvet:           { dx: -0.006, dy:  0.012, alpha: 0.20, blur: 0.014 },
    fg_headphones:      { dx: -0.008, dy:  0.014, alpha: 0.28, blur: 0.014 },
    fg_laptop:          { dx: -0.008, dy:  0.014, alpha: 0.28, blur: 0.014 },
    solo_cin_head:      { dx:  0.002, dy: -0.016, alpha: 0.24, blur: 0.018 },
    solo_cin_plush:     { dx: -0.008, dy: -0.012, alpha: 0.28, blur: 0.014 },
    solo_shiro_lantern: { dx:  0.014, dy: -0.014, alpha: 0.22, blur: 0.018 },
    solo_shiro_head:    { dx:  0.010, dy: -0.016, alpha: 0.32, blur: 0.015 },
    solo_shiro_plush:   { dx:  0.008, dy: -0.012, alpha: 0.24, blur: 0.014 },
    solo_rei_chime:     { dx: -0.012, dy: -0.012, alpha: 0.22, blur: 0.016 },
    solo_rei_head:      { dx: -0.011, dy: -0.016, alpha: 0.34, blur: 0.016 }
  };

  const CHAR_META = {
    left: {
      name: 'Shiro',
      model: 'Claude',
      accent: '#D97757',
      glow: 'rgba(217, 119, 87, 0.42)',
      rim: [1.0, 0.68, 0.56],
      eyeTint: [1.0, 0.56, 0.82],
      eyeRgb: '255, 150, 212',
      anchor: { u: 0.220, v: 0.145 },
      focus: { u: 0.235, v: 0.45, zoom: 0.28, roll: -0.022, rgb: '249, 168, 212' },
      svg: `<svg viewBox="0 0 24 24" fill="#D97757" xmlns="http://www.w3.org/2000/svg"><path d="m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z"/></svg>`
    },
    center: {
      name: 'Cinnamley',
      model: 'GPT',
      accent: '#93c5fd',
      glow: 'rgba(147, 197, 253, 0.42)',
      rim: [0.64, 0.84, 1.0],
      eyeTint: [0.50, 0.88, 1.0],
      eyeRgb: '128, 224, 255',
      anchor: { u: 0.625, v: 0.088 },
      focus: { u: 0.510, v: 0.34, zoom: 0.26, roll: 0.015, rgb: '147, 197, 253' },
      svg: `<svg viewBox="0 0 24 24" fill="#e0f2fe" fill-rule="evenodd" xmlns="http://www.w3.org/2000/svg"><path d="M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z"/></svg>`
    },
    right: {
      name: 'Rei',
      model: 'Gemini',
      accent: '#c4b5fd',
      glow: 'rgba(196, 181, 253, 0.42)',
      rim: [0.80, 0.64, 1.0],
      eyeTint: [0.82, 0.58, 1.0],
      eyeRgb: '212, 152, 255',
      anchor: { u: 0.815, v: 0.165 },
      focus: { u: 0.760, v: 0.43, zoom: 0.28, roll: 0.022, rgb: '196, 181, 253' },
      svg: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="gemGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#9168C0"/><stop offset="45%" stop-color="#5684D1"/><stop offset="100%" stop-color="#1BA1E3"/></linearGradient></defs><path d="M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81" fill="url(#gemGrad)"/></svg>`
    }
  };

  const hoverState = {
    active: null,
    prevRendered: null,
    vals: { left: 0, center: 0, right: 0 },
    any: 0
  };

  // Cinematic Press-and-Hold Character Focus State (works with desktop mouse & mobile touch!)
  const holdState = {
    active: null,
    lastChar: null,
    progress: 0,
    vals: { left: 0, center: 0, right: 0 },
    petDx: 0,
    petDy: 0,
    startU: 0.5,
    startV: 0.5,
    introStart: 0
  };
  const holdSparks = [];

  function computeHoldCameraOffset(focus, progress, baseScale) {
    if (!focus || progress <= 0.0002) {
      return { offX: 0, offY: 0, zoom: 0, roll: 0 };
    }
    const p = Math.max(0, Math.min(1, progress));
    // Quintic C2 smootherstep eliminates start/release acceleration kinks when zooming in or out
    const eased = p * p * p * (p * (p * 6 - 15) + 10);
    const zoom = focus.zoom * eased;
    const totalScale = baseScale + zoom;
    const maxSafeOff = Math.max(0.02, (totalScale - 1.0) * 0.78);
    const ndcX = focus.u * 2 - 1;
    const ndcY = 1 - focus.v * 2;
    const rawOffX = -ndcX * 0.60 * eased;
    const rawOffY = -ndcY * 0.48 * eased;
    return {
      offX: softClampSymmetric(rawOffX, maxSafeOff, 0.20),
      offY: softClampSymmetric(rawOffY, maxSafeOff, 0.20),
      zoom,
      roll: (focus.roll || 0) * eased
    };
  }

  function computeWordCameraCue(layout, wordIdx, wordCount, baseScale) {
    if (!layout || wordIdx < 0) {
      return { targetX: 0, targetY: 0, targetZoom: 0, targetRoll: 0, impX: 0, impY: 0, impZoom: 0, impRoll: 0 };
    }
    const safeTotal = Math.max(1.06, baseScale || 1.145);
    const maxSafeOff = Math.max(0.012, (safeTotal - 1.0) * 0.32);
    const sign = (wordIdx % 2 === 0) ? 1 : -1;
    const isFirst = wordIdx === 0;
    const normWord = wordCount > 1 ? ((wordIdx / (wordCount - 1)) - 0.5) * 2.0 : 0;

    if (layout.isShortBg) {
      // Dramatic full-height background word cue: bold lens punch + alternating subtle Dutch roll + horizontal sweep
      const rawX = -normWord * 0.020;
      const rawY = isFirst ? -0.008 : (sign * 0.006);
      return {
        targetX: Math.max(-maxSafeOff, Math.min(maxSafeOff, rawX)),
        targetY: Math.max(-maxSafeOff, Math.min(maxSafeOff, rawY)),
        targetZoom: 0.028,
        targetRoll: sign * 0.0085,
        impX: sign * 0.10,
        impY: isFirst ? -0.13 : 0.075 * sign,
        impZoom: isFirst ? 0.30 : 0.19,
        impRoll: sign * 0.062
      };
    }

    // Random depth lyric cue: gently reframe lens toward the lyric's zone + crisp per-word micro-dolly impulse
    const ndcX = ((layout.x ?? 0.5) * 2.0 - 1.0);
    const ndcY = (1.0 - (layout.y ?? 0.5) * 2.0);
    const rawX = -ndcX * 0.036 + normWord * 0.009;
    const rawY = -ndcY * 0.026;
    const baseTilt = (layout.rot || 0) * 0.11 + sign * 0.0055;
    return {
      targetX: Math.max(-maxSafeOff, Math.min(maxSafeOff, rawX)),
      targetY: Math.max(-maxSafeOff, Math.min(maxSafeOff, rawY)),
      targetZoom: layout.slot === 3 ? 0.022 : 0.017,
      targetRoll: Math.max(-0.012, Math.min(0.012, baseTilt)),
      impX: -ndcX * (isFirst ? 0.12 : 0.07) + sign * 0.036,
      impY: (isFirst ? -0.085 : 0.055 * sign),
      impZoom: isFirst ? 0.20 : 0.13,
      impRoll: sign * 0.045
    };
  }

  function clampLayerTransformForEdges(box, offX, offY, scale, camRoll) {
    if (!box || box.length < 4) return { offX, offY, scale };
    const touchL = box[0] <= 0.005;
    const touchR = box[2] >= 0.995;
    const touchT = box[1] <= 0.005;
    const touchB = box[3] >= 0.995;
    const bottomCornerProp = !touchB && box[3] >= 0.96 && (touchL || touchR);
    if (!touchL && !touchR && !touchT && !touchB && !bottomCornerProp) {
      return { offX, offY, scale };
    }
    const roll = camRoll || 0;
    const c = Math.cos(roll);
    const s = Math.abs(Math.sin(roll));
    const pad = 0.024;
    const reqX = c + s / ASPECT + pad;
    const reqY = c + s * ASPECT + pad;
    let safeScale = scale;
    if (touchL || touchR) safeScale = Math.max(safeScale, reqX);
    if (touchT || touchB || bottomCornerProp) safeScale = Math.max(safeScale, reqY);
    const maxOffX = Math.max(0, safeScale - reqX);
    const maxOffY = Math.max(0, safeScale - reqY);
    let safeOffX = offX;
    let safeOffY = offY;
    if (touchL) safeOffX = Math.min(safeOffX, maxOffX);
    if (touchR) safeOffX = Math.max(safeOffX, -maxOffX);
    if (touchT) safeOffY = Math.max(safeOffY, -maxOffY);
    if (touchB || bottomCornerProp) safeOffY = Math.min(safeOffY, maxOffY);
    return { offX: safeOffX, offY: safeOffY, scale: safeScale };
  }

  function computeSoloCharacterPlane(unionBox, offX, offY, scale, camRoll) {
    return clampLayerTransformForEdges(unionBox, offX, offY, scale, camRoll);
  }

  let activeHubId = null;

  function resolveCharacterClickAction(charKey) {
    if (charKey === 'right') {
      return { type: 'hub', hubId: 'gemini', title: 'Đồ họa', model: 'Gemini' };
    }
    if (charKey === 'left') {
      return { type: 'hub', hubId: 'claude', title: 'Cài đặt', model: 'Claude' };
    }
    if (charKey === 'center') {
      return { type: 'hub', hubId: 'gpt', title: 'Đang phát', model: 'GPT' };
    }
    return null;
  }

  function resolveHubFocusChar(hubId) {
    if (hubId === 'gemini') return 'right';
    if (hubId === 'claude') return 'left';
    if (hubId === 'gpt') return 'center';
    return null;
  }

  function computeHoldIntroPhase(elapsedSec) {
    const dt = Math.max(0, Number(elapsedSec) || 0);
    // Crisp anamorphic lens flare flash (0 -> 0.09s peak -> exponential decay over 0.75s)
    const flareIn = Math.min(1, dt / 0.09);
    const flareOut = dt > 0.09 ? Math.exp(-(dt - 0.09) * 4.8) : 1.0;
    const flareAlpha = flareIn * flareOut;
    // Expanding focus shockwave ring (0 -> 0.68s)
    const rNorm = Math.min(1, dt / 0.68);
    const ringProgress = 1 - Math.pow(1 - rNorm, 3);
    const ringAlpha = rNorm < 1 ? Math.sin(rNorm * Math.PI) * (1 - rNorm * 0.35) : 0;
    // Calm ambient orbital arc reticle fading in smoothly (0.18s -> 0.56s)
    const orbitAlpha = Math.max(0, Math.min(1, (dt - 0.18) / 0.38));
    // Tactile micro-dolly impact punch settling cleanly by 0.55s
    const camPunch = dt < 0.58 ? Math.sin(Math.min(1, dt / 0.14) * Math.PI * 0.5) * Math.exp(-Math.max(0, dt - 0.08) * 6.5) * 0.044 : 0;
    return { flareAlpha, ringProgress, ringAlpha, orbitAlpha, camPunch };
  }

  function resolveCharacterIntroMotif(charKey) {
    if (charKey === 'right') return 'prism_star';
    if (charKey === 'left') return 'sunburst_ember';
    if (charKey === 'center') return 'sacred_halo';
    return 'none';
  }

  function parseTrackMetadata(rawTitle) {
    const clean = String(rawTitle || '').trim();
    if (!clean) return { title: 'Chưa có bài hát', artist: 'Kemono Neon Room' };
    const sepIdx = clean.indexOf(' - ');
    if (sepIdx > 0 && sepIdx < clean.length - 3) {
      return {
        artist: clean.slice(0, sepIdx).trim(),
        title: clean.slice(sepIdx + 3).trim()
      };
    }
    return { title: clean, artist: 'Local Audio' };
  }

  function getLayerGroup(id) {
    if (!id || typeof id !== 'string') return null;
    if (id.startsWith('left_')) return 'left';
    if (id.startsWith('center_')) return 'center';
    if (id.startsWith('right_')) return 'right';
    if (id.startsWith('solo_shiro_')) {
      if (id === 'solo_shiro_bg' || id === 'solo_shiro_window_cat' || id === 'solo_shiro_fg_leaves' || id === 'solo_shiro_lantern') return null;
      return 'left';
    }
    if (id.startsWith('solo_cin_')) {
      if (id === 'solo_cin_bg' || id === 'solo_cin_signature') return null;
      return 'center';
    }
    if (id.startsWith('solo_rei_')) {
      if (id === 'solo_rei_bg' || id === 'solo_rei_signature' || id === 'solo_rei_chime' || id === 'solo_rei_fg_blossoms') return null;
      return 'right';
    }
    return null;
  }

  function hitTestCharacter(u, v) {
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    const inEll = (cx, cy, rx, ry) => {
      const dx = (u - cx) / rx, dy = (v - cy) / ry;
      return dx * dx + dy * dy <= 1.0;
    };
    // Front-to-back Z-order: Cinnamley (center) -> Rei (right) -> Shiro (left)
    if (inEll(0.50, 0.30, 0.155, 0.21) || inEll(0.52, 0.64, 0.165, 0.24) || inEll(0.41, 0.11, 0.10, 0.08)) {
      return 'center';
    }
    if (inEll(0.75, 0.43, 0.145, 0.24) || inEll(0.81, 0.70, 0.155, 0.19) || inEll(0.92, 0.54, 0.085, 0.20)) {
      return 'right';
    }
    if (inEll(0.23, 0.41, 0.145, 0.19) || inEll(0.22, 0.68, 0.155, 0.20) || inEll(0.06, 0.62, 0.075, 0.20)) {
      return 'left';
    }
    return null;
  }

  // =========================================================================
  // 6P. KEMONO VISUAL CRAFT ENGINE (Rain Glass · Fur Sheen · Eye Catchlight · Laptop Bounce · Adaptive CRT)
  // =========================================================================
  function hexToRgb01(hex) {
    if (typeof hex !== 'string') return [0.65, 0.58, 0.96];
    const clean = hex.replace('#', '').trim();
    if (clean.length !== 6) return [0.65, 0.58, 0.96];
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return [0.65, 0.58, 0.96];
    return [r / 255, g / 255, b / 255];
  }

  function computeWindowRainRefraction(layerId, ctx = {}) {
    const enabledMaster = ctx.filtersMaster !== false;
    const rawStr = Math.max(0, Math.min(1.5, Number(ctx.fxRainGlass ?? 0.78) || 0));
    const weather = String(ctx.weatherMode || 'clear');
    const weatherInt = Math.max(0, Math.min(1.5, Number(ctx.weatherIntensity ?? 1.0) || 0));
    if (!enabledMaster || rawStr <= 0.005 || weather !== 'rain' || weatherInt <= 0.01) {
      return { enabled: false, str: 0, speed: 0, mode: 0 };
    }
    const mode = layerId === 'bg_room' ? 1 : (layerId === 'solo_shiro_bg' ? 2 : 0);
    if (!mode) return { enabled: false, str: 0, speed: 0, mode: 0 };
    const bass = Math.max(0, Math.min(1.5, Number(ctx.bass) || 0));
    const reduced = Boolean(ctx.reducedMotion);
    const str = Math.min(1.35, rawStr * (0.45 + 0.55 * weatherInt) * (1.0 + bass * 0.14));
    const speed = reduced ? 0.0 : Math.min(1.65, 0.78 + weatherInt * 0.42 + bass * 0.18);
    return { enabled: str > 0.005, str, speed, mode };
  }

  const FUR_SHEEN_PROFILES = {
    // Main Room Kemono hair, bangs, fox/cat ears, tails & plush
    left_bangs:       { w: 0.92, angle: -0.28, band: 0.40, freq: 1.05 },
    left_ear_L:       { w: 0.84, angle: -0.42, band: 0.34, freq: 1.15 },
    left_ear_R:       { w: 0.84, angle:  0.34, band: 0.34, freq: 1.15 },
    left_tail:        { w: 0.96, angle: -0.22, band: 0.54, freq: 0.92 },
    left_plush:       { w: 0.52, angle: -0.18, band: 0.48, freq: 0.85 },
    center_backhair:  { w: 0.88, angle: -0.24, band: 0.44, freq: 0.96 },
    center_bangs:     { w: 0.95, angle: -0.20, band: 0.38, freq: 1.08 },
    center_ear_L:     { w: 0.82, angle: -0.38, band: 0.34, freq: 1.12 },
    center_ear_R:     { w: 0.82, angle:  0.36, band: 0.34, freq: 1.12 },
    right_backhair:   { w: 0.86, angle:  0.26, band: 0.46, freq: 0.96 },
    right_bangs:      { w: 0.94, angle:  0.22, band: 0.38, freq: 1.08 },
    right_ear_L:      { w: 0.84, angle: -0.34, band: 0.34, freq: 1.16 },
    right_ear_R:      { w: 0.84, angle:  0.40, band: 0.34, freq: 1.16 },
    right_tail:       { w: 0.98, angle:  0.28, band: 0.52, freq: 0.90 },
    // Solo Portraits: Shiro, Cin, Rei
    solo_shiro_bangs:     { w: 0.94, angle: -0.26, band: 0.38, freq: 1.05 },
    solo_shiro_ear_left:  { w: 0.84, angle: -0.44, band: 0.34, freq: 1.14 },
    solo_shiro_ear_right: { w: 0.84, angle:  0.32, band: 0.34, freq: 1.14 },
    solo_shiro_plush:     { w: 0.50, angle: -0.16, band: 0.48, freq: 0.86 },
    solo_cin_bangs:       { w: 0.95, angle: -0.20, band: 0.38, freq: 1.06 },
    solo_cin_wings_hair:  { w: 0.88, angle: -0.24, band: 0.44, freq: 0.95 },
    solo_cin_wing_l:      { w: 0.78, angle: -0.36, band: 0.42, freq: 1.00 },
    solo_cin_wing_r:      { w: 0.78, angle:  0.36, band: 0.42, freq: 1.00 },
    solo_cin_ear_l:       { w: 0.84, angle: -0.38, band: 0.34, freq: 1.12 },
    solo_cin_ear_r:       { w: 0.84, angle:  0.36, band: 0.34, freq: 1.12 },
    solo_cin_plush:       { w: 0.48, angle: -0.15, band: 0.48, freq: 0.85 },
    solo_rei_backhair:    { w: 0.88, angle:  0.24, band: 0.45, freq: 0.95 },
    solo_rei_bangs:       { w: 0.94, angle:  0.20, band: 0.38, freq: 1.06 }
  };

  function computeLayerFurSheen(layerId, ctx = {}) {
    const prof = FUR_SHEEN_PROFILES[layerId];
    if (!prof || ctx.filtersMaster === false) {
      return { enabled: false, str: 0, angle: 0, bandPos: 0.4, freq: 1.0 };
    }
    const rawStr = Math.max(0, Math.min(1.5, Number(ctx.fxFurSheen ?? 0.72) || 0));
    if (rawStr <= 0.005) {
      return { enabled: false, str: 0, angle: prof.angle, bandPos: prof.band, freq: prof.freq };
    }
    const mx = Math.max(-1, Math.min(1, Number(ctx.mouseX) || 0));
    const my = Math.max(-1, Math.min(1, Number(ctx.mouseY) || 0));
    const vocal = Math.max(0, Math.min(1.5, Number(ctx.vocal) || 0));
    const t = Number(ctx.time) || 0;
    const reduced = Boolean(ctx.reducedMotion);
    const drift = reduced ? 0 : (Math.sin(t * 0.85 + prof.angle * 3.0) * 0.042);
    const bandPos = Math.max(0.12, Math.min(0.88, prof.band + my * 0.095 + mx * 0.045 + drift));
    const str = Math.min(0.42, rawStr * prof.w * (0.21 + vocal * 0.075));
    return {
      enabled: str > 0.004,
      str,
      angle: prof.angle + (reduced ? 0 : mx * 0.08),
      bandPos,
      freq: prof.freq
    };
  }

  const IRIS_EYE_CENTERS = {
    left_iris:   [0.211, 0.226, 0.866, 0.738],
    center_iris: [0.171, 0.712, 0.835, 0.208],
    right_iris:  [0.151, 0.806, 0.787, 0.212]
  };

  function computeEyeCatchlightParams(layerId, ctx = {}) {
    const centers = IRIS_EYE_CENTERS[layerId];
    if (!centers || ctx.filtersMaster === false) {
      return { enabled: false, str: 0, offX: 0, offY: 0, depth: 0, centers: [0.25, 0.5, 0.75, 0.5] };
    }
    const rawStr = Math.max(0, Math.min(1.5, Number(ctx.fxEyeCatch ?? 0.85) || 0));
    const blink = Math.max(0, Math.min(1, Number(ctx.blink) || 0));
    if (rawStr <= 0.005 || blink >= 0.88) {
      return { enabled: false, str: 0, offX: 0, offY: 0, depth: 0, centers };
    }
    const openVis = 1.0 - smoothstep(0.48, 0.88, blink);
    const reduced = Boolean(ctx.reducedMotion);
    const mx = reduced ? 0 : Math.max(-1, Math.min(1, Number(ctx.mouseX) || 0));
    const my = reduced ? 0 : Math.max(-1, Math.min(1, Number(ctx.mouseY) || 0));
    const high = Math.max(0, Math.min(1.5, Number(ctx.high) || 0));
    const offX = Math.max(-0.048, Math.min(0.048, mx * 0.036));
    const offY = Math.max(-0.038, Math.min(0.038, my * 0.028));
    const str = Math.min(0.75, rawStr * openVis * (0.44 + high * 0.14));
    const depth = Math.min(1.0, 0.55 + Math.hypot(mx, my) * 0.35);
    return { enabled: str > 0.005, str, offX, offY, depth, centers };
  }

  const LAPTOP_BOUNCE_WEIGHTS = {
    fg_duvet:       0.92,
    fg_laptop:      0.56,
    right_body:     0.64,
    right_head:     0.42,
    right_bangs:    0.34,
    right_tail:     0.72,
    center_body:    0.58,
    center_head:    0.34,
    center_bangs:   0.26,
    left_hoodie:    0.28,
    left_plush:     0.34,
    bg_room:        0.24
  };

  function computeLaptopBounceParams(layerId, ctx = {}) {
    if (ctx.soloChar || ctx.filtersMaster === false) {
      return { enabled: false, rgb: [0, 0, 0], str: 0 };
    }
    const w = LAPTOP_BOUNCE_WEIGHTS[layerId] || 0;
    const rawStr = Math.max(0, Math.min(1.5, Number(ctx.fxLapBounce ?? 0.75) || 0));
    if (w <= 0 || rawStr <= 0.005) {
      return { enabled: false, rgb: [0, 0, 0], str: 0 };
    }
    const look = (typeof CIN_LOOKS === 'object' && CIN_LOOKS && CIN_LOOKS[ctx.trackId])
      ? CIN_LOOKS[ctx.trackId]
      : ['#7af5ff', '#b689ff', 'rain'];
    const cCold = hexToRgb01(look[0]);
    const cWarm = hexToRgb01(look[1]);
    const bass = Math.max(0, Math.min(1.5, Number(ctx.bass) || 0));
    const mid = Math.max(0, Math.min(1.5, Number(ctx.mid) || 0));
    const vocal = Math.max(0, Math.min(1.5, Number(ctx.vocal) || 0));
    const mixW = Math.max(0, Math.min(1, 0.32 + vocal * 0.45 + Math.sin((Number(ctx.time) || 0) * 0.65) * 0.14));
    const rgb = [
      cCold[0] * (1 - mixW) + cWarm[0] * mixW,
      cCold[1] * (1 - mixW) + cWarm[1] * mixW,
      cCold[2] * (1 - mixW) + cWarm[2] * mixW
    ];
    const eqDrive = 0.34 + bass * 0.40 + mid * 0.24 + vocal * 0.22;
    const str = Math.min(0.46, rawStr * w * eqDrive * 0.36);
    return { enabled: str > 0.005, rgb, str };
  }

  const CRT_TRACK_WEIGHTS = {
    idiot: 1.00,
    pupstar: 0.92,
    magicaldoctor: 0.85,
    spellcaster: 0.72,
    heavensays: 0.68,
    livelearn: 0.65,
    riddance: 0.52,
    naive: 0.38
  };

  function computeAdaptiveDropCrt(ctx = {}) {
    if (ctx.filtersMaster === false || ctx.reducedMotion) {
      return { enabled: false, mix: 0, scanline: 0, edgeChroma: 0 };
    }
    const rawStr = Math.max(0, Math.min(1.5, Number(ctx.fxDropCrt ?? 0.62) || 0));
    if (rawStr <= 0.005) {
      return { enabled: false, mix: 0, scanline: 0, edgeChroma: 0 };
    }
    const mvKey = String(ctx.mvKey || 'calm');
    const dropEnergy = Math.max(0, Math.min(1.5, Number(ctx.dropEnergy) || 0));
    const kick = Math.max(0, Math.min(1.5, Number(ctx.kick) || 0));
    const sectionDrive = mvKey === 'drop' ? 1.0 : (mvKey === 'rise' ? 0.52 : 0.0);
    const energyDrive = dropEnergy > 0.35 ? Math.min(1.0, (dropEnergy - 0.35) * 1.45) : 0.0;
    const trigger = Math.max(sectionDrive, energyDrive);
    if (trigger <= 0.01) {
      return { enabled: false, mix: 0, scanline: 0, edgeChroma: 0 };
    }
    const trackW = CRT_TRACK_WEIGHTS[ctx.trackId] ?? 0.60;
    const rawMix = trigger * trackW * rawStr * (0.72 + kick * 0.24);
    const mix = Math.min(0.68, rawMix);
    const scanline = Math.min(0.14, mix * 0.19);
    const edgeChroma = Math.min(0.0045, mix * 0.0062);
    return { enabled: mix > 0.008, mix, scanline, edgeChroma };
  }

  let lastVisualCraft = {
    weatherMode: 'clear',
    weatherIntensity: 1.0,
    mouseX: 0,
    mouseY: 0,
    bass: 0,
    mid: 0,
    vocal: 0,
    high: 0,
    kick: 0,
    dropEnergy: 0,
    trackId: 'riddance',
    soloChar: null,
    mvKey: 'calm',
    time: 0,
    blink: { left: 0, center: 0, right: 0 },
    crt: { enabled: false, mix: 0, scanline: 0, edgeChroma: 0 }
  };

  const badgeEl    = document.getElementById('charBadge');
  const badgeLogo  = document.getElementById('badgeLogo');
  const badgeName  = document.getElementById('badgeName');
  const badgeModel = document.getElementById('badgeModel');
  const focusScrim = document.getElementById('focusScrim');

  let lastCamRoll = 0;
  let lastActiveFishK = 0;

  const liveEyeGlowState = {
    left:   { eyes: [], auraAlpha: 0, auraScale: 1.0 },
    center: { eyes: [], auraAlpha: 0, auraScale: 1.0 },
    right:  { eyes: [], auraAlpha: 0, auraScale: 1.0 }
  };

  function updateMesh(id, deformFn, offX, offY, scale, glowBoost, shadowShiftX = 0, shadowShiftY = 0, glitchAmt = 0, timeSec = 0, bgPulseAmt = 0, layerAlpha = 1.0, eyeShimmer = 0.0, windowSkyAmt = 0.0, eyeGlowAmt = 0.0) {
    const m = meshes[id];
    if (!m || !m.tex || !layerVisible[id] || layerAlpha <= 0.004) return;
    const wuv = m.worldUvs;
    const pos = m.posArr;
    for (let i = 0; i < m.nVerts; i++) {
      const [u, v] = deformFn(wuv[i * 2], wuv[i * 2 + 1]);
      pos[i * 2]     = u * 2 - 1;
      pos[i * 2 + 1] = 1 - v * 2;
    }

    const grp = getLayerGroup(id);
    const isIris = id.endsWith('_iris');
    const isHaloLayer = (id === 'center_halo' || id === 'solo_cin_halo');
    const isFaceOverlay = isIris || id.endsWith('_blink') || id.endsWith('_bangs') || id === 'solo_cin_x_glitch';
    const isBgLike = id.startsWith('bg_') || id.endsWith('_bg') || id.endsWith('_signature') || id === 'solo_shiro_window_cat';
    const holdVal = grp ? holdState.vals[grp] : 0;
    const hVal = grp ? Math.min(1.55, hoverState.vals[grp] + holdVal * 0.72) : 0;
    const otherHover = grp
      ? Math.max(grp === 'left' ? 0 : hoverState.vals.left, grp === 'center' ? 0 : hoverState.vals.center, grp === 'right' ? 0 : hoverState.vals.right)
      : (isBgLike ? hoverState.any * 0.85 : hoverState.any * 0.40);
    const otherHold = grp
      ? Math.max(grp === 'left' ? 0 : holdState.vals.left, grp === 'center' ? 0 : holdState.vals.center, grp === 'right' ? 0 : holdState.vals.right)
      : (isBgLike ? holdState.progress * 1.35 : holdState.progress * 0.85);
    // Softly dim character silhouettes when a background (slot 0) lyric is active,
    // while keeping *_iris, *_halo & solo_cin_x_glitch 100% un-dimmed so glowing eyes/halos pierce cleanly!
    const bgCharDim = (grp && !isHaloLayer && !isIris && id !== 'solo_cin_x_glitch')
      ? bgLyricDim * (1.0 - holdVal * 0.92 - (hoverState.vals[grp] || 0) * 0.55) * 1.25
      : 0;
    const dVal = Math.min(1.85, otherHover + otherHold * 0.85 + bgCharDim);
    const rim = grp ? (isIris && CHAR_META[grp].eyeTint ? CHAR_META[grp].eyeTint : CHAR_META[grp].rim) : [0.8, 0.6, 1.0];
    const rawFinalScale = scale + (grp ? hoverState.vals[grp] : 0) * 0.012 + holdVal * 0.022;
    // Clamp non-character edge-anchored layers (BG + foreground props/duvet) so cropped borders can never enter the viewport
    const safeT = grp
      ? { offX, offY, scale: rawFinalScale }
      : clampLayerTransformForEdges(m.def.box, offX, offY, rawFinalScale, lastCamRoll);
    const drawOffX = safeT.offX;
    const drawOffY = safeT.offY;
    const finalScale = safeT.scale;
    m.lastOffX = drawOffX; m.lastOffY = drawOffY; m.lastScale = finalScale;

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, m.tex);

    gl.bindBuffer(gl.ARRAY_BUFFER, m.posBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, m.uvBuf);
    gl.enableVertexAttribArray(locUv);
    gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.idxBuf);

    const layerDof = (lastOpticalDof && lastOpticalDof.enabled)
      ? computeLayerOpticalDof(getLayerOpticalDepth(id), lastOpticalDof.focalZ, lastOpticalDof.effStrength, {
          enabled: true,
          tol: lastOpticalDof.tol,
          isSoftwareGl: IS_SOFTWARE_GL
        })
      : { coc: 0, screenRadius: 0, bokehBoost: 0, shadowBlurAdd: 0 };
    const [dofRadU, dofRadV] = layerDof.screenRadius > 0.0001
      ? computeLayerDofUvRadius(layerDof.screenRadius, m.def.box, finalScale, ASPECT)
      : [0, 0];

    // 1. Dynamic Inter-Layer Soft Cast Shadow Pass (reuses exact deformed mesh!)
    const sh = SHADOW_PROFILES[id];
    if (sh && cfg.shadows && cfg.shadow > 0.01) {
      if (stencilPassActive) {
        gl.stencilMask(0x00);
        gl.stencilFunc(gl.ALWAYS, 0, 0xFF);
      }
      const soft = cfg.shadowSoft;
      const shOffX = drawOffX + (sh.dx + shadowShiftX) * soft;
      const shOffY = drawOffY + (sh.dy + shadowShiftY) * soft;
      const shAlpha = Math.min(0.82, sh.alpha * cfg.shadow);
      const bx = sh.blur * soft + layerDof.shadowBlurAdd;
      const by = (sh.blur * soft + layerDof.shadowBlurAdd) * ((m.def.box[2] - m.def.box[0]) / Math.max(0.05, m.def.box[3] - m.def.box[1])) * ASPECT * 0.55;
      gl.uniform2f(locOff, shOffX, shOffY);
      gl.uniform1f(locScale, finalScale);
      gl.uniform1f(locGlow, 0.0);
      gl.uniform1f(locShA, shAlpha);
      gl.uniform2f(locShB, bx, Math.min(0.068, by));
      gl.uniform1f(locGlitch, 0.0);
      gl.uniform1f(locTime, timeSec);
      gl.uniform1f(locBgPulse, 0.0);
      gl.uniform1f(locEdgeOnly, 0.0);
      gl.uniform1f(locAlpha, 1.0);
      gl.uniform1f(locNoRimEdge, 0.0);
      gl.uniform1f(locEyeShimmer, 0.0);
      gl.uniform1f(locEyeGlow, 0.0);
      gl.uniform1f(locWindowSky, 0.0);
      gl.uniform1f(locLyricNeon, 0.0);
      gl.uniform2f(locDofRad, 0.0, 0.0);
      gl.uniform1f(locDofBokeh, 0.0);
      gl.uniform1f(locRimLightStr, 0.0);
      gl.uniform1f(locGoboAmt, 0.0);
      gl.uniform4f(locRainGlass, 0.0, 0.0, 0.0, 0.0);
      gl.uniform4f(locFurSheen, 0.0, 0.0, 0.0, 0.0);
      gl.uniform4f(locEyeCatch, 0.0, 0.0, 0.0, 0.0);
      gl.uniform4f(locLapBounce, 0.0, 0.0, 0.0, 0.0);
      gl.drawElements(gl.TRIANGLES, m.indices.length, gl.UNSIGNED_SHORT, 0);
    }

    if (stencilPassActive) {
      if (grp && !isHaloLayer && !isFaceOverlay) {
        gl.stencilMask(0xFF);
        gl.stencilFunc(gl.ALWAYS, 1, 0xFF);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
      } else {
        gl.stencilMask(0x00);
        gl.stencilFunc(gl.ALWAYS, 0, 0xFF);
      }
    }

    // 2. Crisp Artwork Pass (with silhouette rim highlight on hover; seamless alpha, catchlight, BG-lyric eye glow, 4-tier optical DOF, 3-source 2.5D Rim Lighting & Window Cloud-Shadow Gobo)
    const layerRim = computeLayerRimUniforms(id, lastSceneRim, m.def.box, finalScale, ASPECT);
    const layerGobo = computeLayerGoboUniforms(id, lastDepthAtmos);
    gl.uniform2f(locOff, drawOffX, drawOffY);
    gl.uniform1f(locScale, finalScale);
    gl.uniform1f(locGlow, glowBoost * (1 - .65*aurora.mix));
    gl.uniform1f(locShA, 0.0);
    gl.uniform2f(locShB, 0.0, 0.0);
    gl.uniform1f(locHover, 0.0);
    gl.uniform1f(locDim, dVal);
    gl.uniform3f(locRim, rim[0], rim[1], rim[2]);
    gl.uniform2f(locTexel, 1.0 / (m.texW || 512), 1.0 / (m.texH || 512));
    gl.uniform1f(locGlitch, glitchAmt);
    gl.uniform1f(locTime, timeSec);
    gl.uniform1f(locBgPulse, bgPulseAmt);
    gl.uniform1f(locEdgeOnly, 0.0);
    gl.uniform1f(locAlpha, layerAlpha);
    gl.uniform1f(locNoRimEdge, isFaceOverlay ? 1.0 : 0.0);
    gl.uniform1f(locEyeShimmer, eyeShimmer * (1 - .35*aurora.mix));
    gl.uniform1f(locEyeGlow, eyeGlowAmt * (1-.76*aurora.mix));
    gl.uniform1f(locWindowSky, windowSkyAmt);
    gl.uniform1f(locLyricNeon, 0.0);
    gl.uniform2f(locDofRad, dofRadU, dofRadV);
    gl.uniform1f(locDofBokeh, layerDof.bokehBoost);
    gl.uniform1f(locRimLightStr, layerRim.enabled ? layerRim.str : 0.0);
    if (layerRim.enabled) {
      gl.uniform3f(locRimWinCol, layerRim.winRgb[0], layerRim.winRgb[1], layerRim.winRgb[2]);
      gl.uniform3f(locRimLapCol, layerRim.lapRgb[0], layerRim.lapRgb[1], layerRim.lapRgb[2]);
      gl.uniform3f(locRimHaloCol, layerRim.haloRgb[0], layerRim.haloRgb[1], layerRim.haloRgb[2]);
      gl.uniform2f(locRimHaloDir, layerRim.haloDir[0], layerRim.haloDir[1]);
      gl.uniform2f(locRimStep, layerRim.stepUv[0], layerRim.stepUv[1]);
    }
    gl.uniform1f(locGoboAmt, layerGobo.enabled ? layerGobo.amt : 0.0);
    if (layerGobo.enabled) {
      gl.uniform3f(locGoboTint, layerGobo.tint[0], layerGobo.tint[1], layerGobo.tint[2]);
      gl.uniform4f(locGoboParams, layerGobo.params[0], layerGobo.params[1], layerGobo.params[2], layerGobo.params[3]);
    }
    if (aurora.mix > 0) {
      const role = id === 'bg_room' ? 1 : id === 'bg_vines' ? 5 :
        isIris || isHaloLayer ? 3 : id.startsWith('fg_') ? 4 : 2;
      gl.uniform1f(locRoomLayer, role);
    }
    const vc = lastVisualCraft;
    const rainGlass = computeWindowRainRefraction(id, {
      filtersMaster: cfg.filtersMaster,
      fxRainGlass: cfg.fxRainGlass,
      weatherMode: vc.weatherMode,
      weatherIntensity: vc.weatherIntensity,
      bass: vc.bass,
      reducedMotion: prefersReducedMotion
    });
    const furSheen = computeLayerFurSheen(id, {
      filtersMaster: cfg.filtersMaster,
      fxFurSheen: cfg.fxFurSheen,
      mouseX: vc.mouseX,
      mouseY: vc.mouseY,
      vocal: vc.vocal,
      time: timeSec,
      reducedMotion: prefersReducedMotion
    });
    const blinkForIris = id === 'left_iris' ? vc.blink.left : (id === 'center_iris' ? vc.blink.center : (id === 'right_iris' ? vc.blink.right : 0));
    const eyeCatch = computeEyeCatchlightParams(id, {
      filtersMaster: cfg.filtersMaster,
      fxEyeCatch: cfg.fxEyeCatch,
      mouseX: vc.mouseX,
      mouseY: vc.mouseY,
      high: vc.high,
      blink: blinkForIris,
      reducedMotion: prefersReducedMotion
    });
    const lapBounce = computeLaptopBounceParams(id, {
      filtersMaster: cfg.filtersMaster,
      fxLapBounce: cfg.fxLapBounce,
      soloChar: vc.soloChar,
      trackId: vc.trackId,
      bass: vc.bass,
      mid: vc.mid,
      vocal: vc.vocal,
      time: timeSec
    });
    gl.uniform4f(locRainGlass, rainGlass.enabled ? rainGlass.str : 0.0, rainGlass.speed, rainGlass.mode, 0.0);
    gl.uniform4f(locFurSheen, furSheen.enabled ? furSheen.str * (1 + (prefersReducedMotion ? 0 : .32*windowLight.glint)) : 0.0, furSheen.angle, furSheen.bandPos, furSheen.freq);
    gl.uniform4f(locEyeCatch, eyeCatch.enabled ? eyeCatch.str * (1 + (prefersReducedMotion ? 0 : .24*windowLight.low)) : 0.0, eyeCatch.offX, eyeCatch.offY, eyeCatch.depth);
    gl.uniform4f(locEyeCenters, eyeCatch.centers[0], eyeCatch.centers[1], eyeCatch.centers[2], eyeCatch.centers[3]);
    gl.uniform4f(locLapBounce, lapBounce.rgb[0], lapBounce.rgb[1], lapBounce.rgb[2], lapBounce.enabled ? lapBounce.str : 0.0);
    gl.drawElements(gl.TRIANGLES, m.indices.length, gl.UNSIGNED_SHORT, 0);
    // Other draws share this program (lyrics, weather, atmosphere and shadows).
    if (aurora.mix > 0) gl.uniform1f(locRoomLayer, 0);
    gl.uniform4f(locRainGlass, 0.0, 0.0, 0.0, 0.0);
    gl.uniform4f(locFurSheen, 0.0, 0.0, 0.0, 0.0);
    gl.uniform4f(locEyeCatch, 0.0, 0.0, 0.0, 0.0);
    gl.uniform4f(locLapBounce, 0.0, 0.0, 0.0, 0.0);
  }

